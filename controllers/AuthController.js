const {
  updateProfile,
  registerUserToAlumni,
  registerAlumniWithExcel,
  insertAlumni,
  destroyAlumni,
  login,
  refreshToken,
  logout,
  forgotPassword,
  validateToken,
  checkTokenAndPin,
  resetPassword
} = require("../services/AuthService");

// Dibaca saat request karena dotenv baru dimuat setelah semua module di-require.
// Frontend lintas domain membutuhkan SameSite=None dan Secure (HTTPS).
const getRefreshTokenCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: process.env.COOKIE_SAME_SITE || 'lax',
  };
};

let self = {};

self.login = async (req, res, next) => {
  try {
    const result = await login(req.user)

    res.set('Cache-Control', 'no-store');
    res.cookie('refreshToken', result.refreshToken, {
      ...getRefreshTokenCookieOptions(),
      maxAge: 86400000,
    });

    res.sendSuccess({ token: result.accessToken }, 'Login successfully', 200, undefined, {
      token: result.accessToken, // dipertahankan untuk kompatibilitas client lama
    });
  } catch (error) {
    next(error)
  }
};

self.refreshToken = async (req, res, next) => {
  try {
    const user = req.refreshUser;

    const newToken = await refreshToken(user);

    res.set('Cache-Control', 'no-store');
    res.sendSuccess({ token: newToken }, 'Token refreshed successfully', 200, undefined, {
      token: newToken, // dipertahankan untuk kompatibilitas client lama
    });
  } catch (error) {
    next(error)
  }
};

self.register = async (req, res, next) => {
  try {
    const data = await registerUserToAlumni(req.body, req.transaction);
    await res.sendSuccess(data, "User registered successfully", 201);
  } catch (error) {
    next(error);
  }
};

self.uploadAlumniSheet = async (req, res, next) => {
  try {
     await registerAlumniWithExcel(req.user, req.cleanedExcelData, req.transaction);

     res.sendSuccess([], 'File uploaded successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.createAlumni = async (req, res, next) => {
  try {
    const result = await insertAlumni(req.user, req.body, req.transaction);
    
    res.sendSuccess(result, "Alumni registered successfully", 201);
  } catch (error) {
    next(error);
  }
};

self.getProfile = async (req, res, next) => {
  res.sendSuccess(req.user, "Profile fetched successfully");
};

self.logout = async (req, res, next) => {
  try {
    await logout(req.user)

    res.clearCookie("refreshToken", getRefreshTokenCookieOptions());

    res.sendSuccess(null, "Logout successfully");
  } catch (error) {
    next(error);
  }
};

self.updateProfile = async (req, res, next) => {
  try {
    const currentUser = req.user;
    
    const result = await updateProfile(currentUser, req.body);

    res.sendSuccess(result, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
};

self.deleteAlumni = async (req, res, next) => {
  try {
    const result = await destroyAlumni(req.user, req.alumni, req.transaction);
    
    res.sendSuccess(result, "Alumni deleted successfully");
  } catch (error) {
    next(error);
  }
};

self.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    await forgotPassword(email);
    res.sendSuccess(null, "OTP successfully sent to your email", 200);
  } catch (err) {
    next(err);
  }
};


self.validateToken = async (req, res, next) => {
  try {
    await validateToken(req.params.token, req.user);
    res.sendSuccess(null, "Token valid", 200);
  } catch (err) {
    next(err);
  }
};

self.checkTokenAndPin = async (req, res, next) => {
  try {
    await checkTokenAndPin(req.params.token, req.body.otp, req.user);
    res.sendSuccess(null, "OTP valid", 200);
  } catch (err) {
    next(err);
  }
};

self.resetPassword = async (req, res, next) => {
  try {
    const { newPassword, otp } = req.body;
    await resetPassword(req.params.token, otp, newPassword, req.user);
    res.sendSuccess(null, "Password updated successfully", 200);
  } catch (err) {
    next(err);
  }
};

module.exports = self;
