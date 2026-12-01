const { User, Role, UserRole, Alumni, UserPasswordReset } = require('../models');
const { createUserActivity } = require('./UserActivityService');
const { generateAccessToken, generateRefreshToken } = require('../utils/JWT');
const { generateOTP } = require('../utils/GenerateOTP');
const { sendResetPasswordEmail } = require('../utils/SendOTPEmail');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const HttpError = require('../utils/HttpError');
const AlumniMasterService = require('./AlumniMasterService');
const bcryptjs = require('bcryptjs');

const PROFILE_UPDATABLE_FIELDS = [
  'username',
  'first_name',
  'last_name',
  'phone',
  'email',
  'password',
];

let self = {};

self.login = async (user) => {
  try {
    const payload = {
      id: user?.id,
      username: user?.username,
      first_name: user?.first_name,
      last_name: user?.last_name,
      phone: user?.phone,
      email: user?.email,
      role: user?.roles?.[0]?.role_name,
    };

    const accessToken = generateAccessToken(payload);

    const refreshToken = generateRefreshToken(payload);

    await createUserActivity(
      {
        user_id: user?.id,
        activity_name: `${user?.username} logged in at ${new Date()}`,
      }
    );

    return { accessToken, refreshToken };
  } catch (error) {
    throw error;
  }
}

self.refreshToken = async (user) => {
  try {
    const newAccessToken = generateAccessToken(user);

    await createUserActivity({
      user_id: user?.id,
      activity_name: `${user?.username} refresh token at ${new Date()}`,
    });

    return newAccessToken
  } catch (error) {
    throw error
  }
}

self.logout = async (user) => {
 try {
   await createUserActivity({
     user_id: user?.id,
     activity_name: `${user?.username} logged out at ${new Date()}`,
   });
 } catch (error) {
   throw error;
 }
}

self.updateProfile = async (user, payload) => {
  try {
    const currentUser = await User.findByPk(user.id);
    const { password, ...profile } = payload;

    if (password) profile.password = await bcryptjs.hash(password, 10);

    await currentUser.update(profile, { fields: PROFILE_UPDATABLE_FIELDS });
    await currentUser.reload();

    await createUserActivity({
      user_id: user.id,
      activity_name: `${user.username} updated profile at ${new Date()}`,
    });

    return currentUser;
  } catch (error) {
    throw error;
  }
};

self.registerUserToAlumni = async (payload, transaction) => {
  try {
    const alumniRole = await Role.findOne({ where: { role_name: 'Alumni' } });
    if (!alumniRole) throw new Error('Alumni role not found');

  const hashedPassword = await bcryptjs.hash(payload.password, 10);

    const newUser = {
      username: payload.username,
      first_name: payload.first_name,
      last_name: payload.last_name,
      phone: payload.phone,
      email: payload.email,
      password: hashedPassword,
    };

    const createdUser = await User.create(newUser, { transaction });

    await UserRole.create(
      {
        user_id: createdUser.id,
        role_id: alumniRole.id,
      },
      { transaction }
    );

    await Alumni.update(
      {
        user_id: createdUser.id,
      },
      { where: { nisn: payload.nisn }, transaction }
    );

    const result = await User.findByPk(createdUser.id, {
      include: [
        {
          association: 'roles',
          through: { attributes: [] },
        },
        {
          association: 'alumni',
        },
      ],
      transaction,
    });

    await createUserActivity(
      {
        user_id: createdUser?.id,
        activity_name: `${createdUser?.username} registered at ${new Date()}`,
      },
      transaction
    );

    return result;
  } catch (error) {
    throw error;
  }
};

self.registerAlumniWithExcel = async (user, cleanedExcelData, transaction) => {
  try {
    await Alumni.bulkCreate(cleanedExcelData, { transaction });

    await createUserActivity(
      {
        user_id: user?.id,
        activity_name: `${
          user?.username
        } uploaded alumni sheet at ${new Date()}`,
      },
      transaction
    );
  } catch (error) {
    throw error;
  }
};

// CRUD master data alumni berada di AlumniMasterService; endpoint /auth tetap dipertahankan
self.insertAlumni = AlumniMasterService.createAlumni;
self.destroyAlumni = AlumniMasterService.deleteAlumni;

self.forgotPassword = async (email) => {
  const existingUser = await User.findOne({
    where: { email, deletedAt: null },
  });
  if (!existingUser) throw new HttpError(404, 'User not found');

  const otp = generateOTP();
  const token = jwt.sign(
    { id: existingUser.id, email: existingUser.email },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  await UserPasswordReset.upsert({
    user_id: existingUser.id,
    otp,
    reset_token: token,
    otp_expired_at: new Date(Date.now() + 60 * 60000),
  });

  const baseResetUrl = process.env.RESET_PASSWORD_URL || 'http://localhost:3000/reset-password';
  const resetUrl = `${baseResetUrl}/${token}`;

  await sendResetPasswordEmail(existingUser.email, otp, resetUrl);

  await createUserActivity({
    user_id: existingUser.id,
    activity_name: `${existingUser.username} requested forgot password at ${new Date()}`,
  });
};

self.validateToken = async (token) => {
  try {
    jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Token is invalid or has expired');
  }

  const record = await UserPasswordReset.findOne({
    where: {
      reset_token: token,
      otp_expired_at: { [Op.gt]: new Date() },
    },
  });

  if (!record) throw new HttpError(404, 'Token is invalid or has expired');

  const user = await User.findByPk(record.user_id);
  if (user) {
    await createUserActivity({
      user_id: user.id,
      activity_name: `${user.username} validated reset token at ${new Date()}`,
    });
  }
};

self.checkTokenAndPin = async (token, otp) => {
  const record = await UserPasswordReset.findOne({
    where: { reset_token: token, otp },
  });

  if (!record) throw new HttpError(401, 'Invalid token or OTP');
  if (new Date() > record.otp_expired_at)
    throw new HttpError(401, 'OTP has expired');

  const user = await User.findByPk(record.user_id);
  if (user) {
    await createUserActivity({
      user_id: user.id,
      activity_name: `${user.username} submitted OTP for password reset at ${new Date()}`,
    });
  }
};

self.resetPassword = async (token, otp, newPassword) => {
  const record = await UserPasswordReset.findOne({
    where: { reset_token: token, otp },
  });

  if (!record) throw new HttpError(401, 'Invalid token or OTP');

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await User.update(
    { password: hashedPassword },
    { where: { id: record.user_id } }
  );

  await UserPasswordReset.destroy({ where: { user_id: record.user_id } });

  const user = await User.findByPk(record.user_id);
  if (user) {
    await createUserActivity({
      user_id: user.id,
      activity_name: `${user.username} successfully reset password at ${new Date()}`,
    });
  }
};

module.exports = self;
