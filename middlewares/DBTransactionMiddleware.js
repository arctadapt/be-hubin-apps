const { sequelize } = require('../models');
const loggers = require('../utils/Loggers');

// Satu transaksi hanya boleh diselesaikan sekali. State ini membuat commit dan rollback
// yang dipanggil bersamaan (response selesai + koneksi terputus + error handler)
// saling menunggu, bukan saling menimpa.
const createTransactionState = (transaction) => {
  let inFlight = null;
  const rollbackCallbacks = [];

  const runRollbackCallbacks = async () => {
    for (const callback of rollbackCallbacks.splice(0)) {
      try {
        await callback();
      } catch (error) {
        loggers.error('Rollback cleanup failed', { error: error.message });
      }
    }
  };

  const commit = async () => {
    if (transaction.finished) return;
    if (inFlight) return inFlight;

    inFlight = transaction.commit();
    try {
      await inFlight;
    } catch (error) {
      inFlight = null;
      throw error;
    }
  };

  const rollback = async () => {
    if (inFlight) await inFlight.catch(() => {});
    if (transaction.finished) return;

    inFlight = transaction.rollback();
    try {
      await inFlight;
    } catch (error) {
      inFlight = null;
      throw error;
    }

    await runRollbackCallbacks();
  };

  return {
    commit,
    rollback,
    onRollback: (callback) => rollbackCallbacks.push(callback),
  };
};

// Hook after-commit tidak boleh melempar error: commit sudah berhasil,
// sehingga kegagalan hook tidak boleh membuat response menjadi error.
const safeCallback = (callback) => async () => {
  try {
    await callback();
  } catch (error) {
    loggers.error('After-commit callback failed', { error: error.message });
  }
};

const DBTransaction = async (req, res, next) => {
  try {
    const transaction = await sequelize.transaction();
    const state = createTransactionState(transaction);

    req.transaction = transaction;
    req.transactionState = state;
    // Pembersihan yang dijalankan hanya jika transaksi di-rollback (mis. file baru yang sudah ditulis)
    req.onRollback = state.onRollback;
    // Pembersihan yang dijalankan hanya setelah commit berhasil (mis. hapus file lama)
    req.afterCommit = (callback) => transaction.afterCommit(safeCallback(callback));

    // Transaksi diselesaikan sebelum response dikirim,
    // sehingga kegagalan commit tidak tersembunyi di balik response sukses.
    const send = res.send.bind(res);
    res.send = (body) => {
      const finish =
        res.statusCode >= 400 ? state.rollback() : state.commit();

      finish
        .then(() => send(body))
        .catch((error) => {
          res.send = send;
          next(error);
        });

      return res;
    };

    // Response berakhir tanpa melewati res.send (mis. sendFile) atau koneksi terputus
    res.on('close', () => {
      const settled = res.writableFinished && res.statusCode < 400;

      (settled ? state.commit() : state.rollback()).catch((error) =>
        loggers.error('Transaction cleanup failed', { error: error.message })
      );
    });

    next();
  } catch (error) {
    next(error);
  }
};

// Dipakai error handler agar rollback selalu lewat state yang sama
DBTransaction.rollbackTransaction = async (req) => {
  if (!req.transactionState) return;

  await req.transactionState.rollback();
};

module.exports = DBTransaction;
