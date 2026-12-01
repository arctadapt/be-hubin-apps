const bcryptjs = require("bcryptjs");
const { body, header, cookie, param } = require("express-validator");
const { User, Alumni, UserPasswordReset } = require("../models");
const {
  decodedRefreshToken,
  decodedAccessToken,
} = require("../utils/JWT");
const { validateExcel } = require(".");
const xlsx = require('xlsx');
const moment = require('moment');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');

let self = {};

self.loginValidation = [
  body("email")
    .notEmpty()
    .withMessage("email is required")
    .bail()
    .isEmail()
    .withMessage("email must be valid")
    .bail()
    .custom(async (val, { req }) => {
      const userByEmail = await User.scope('withPassword').findOne({
        where: { email: val, deletedAt: null },
        include: [
          {
            association: 'roles',
            through: { attributes: [] },
          },
        ],
        transaction: req.transaction,
      });
      if (!userByEmail) throw new Error("Invalid email.");

      req.user = userByEmail;
      return true;
    }),
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long")
    .bail()
    .custom(async (val, { req }) => {
      const isValid =
        req.user && (await bcryptjs.compare(val, req?.user?.password));
      if (!isValid) throw new Error("Invalid password.");
      return true;
    }),
];

self.refreshTokenValidation = [
  header("Authorization")
    .notEmpty()
    .withMessage("Access Denied!")
    .bail()
    .custom((val, { req }) => {
      const token = val.split(" ")[1];
      if (!token) throw new Error("Access Denied!");

      const decodedAccess = decodedAccessToken(token, {
        ignoreExpiration: true,
      });
      req.decodedAccessToken = decodedAccess;
      return true;
    }),
  cookie("refreshToken")
    .notEmpty()
    .withMessage("Access Denied!")
    .bail()
    .custom(async (val, { req }) => {
      const decodedAccess = req.decodedAccessToken;
      if (!decodedAccess) return true;

      const docodedRefresh = decodedRefreshToken(val);
      if (decodedAccess.data.id !== docodedRefresh.data.id)
        throw new Error("Invalid Token");

      const activeUser = await User.findOne({
        where: { id: docodedRefresh.data.id, deletedAt: null },
        attributes: ["id"],
      });
      if (!activeUser) throw new Error("Invalid Token");

      req.decodedRefreshToken = docodedRefresh;
      return true;
    }),
];

self.profileUpdateValidation = [
  body('first_name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('first_name is required')
    .bail()
    .isLength({ min: 3 })
    .withMessage('first_name must be at least 3 characters long')
    .bail()
    .isLength({ max: 15 })
    .withMessage('first_name must be at most 15 characters long'),
  body('last_name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('last_name is required')
    .bail()
    .isLength({ min: 3 })
    .withMessage('last_name must be at least 3 characters long')
    .bail()
    .isLength({ max: 15 })
    .withMessage('last_name must be at most 15 characters long'),
  body('username')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('username is required')
    .bail()
    .isLength({ min: 3 })
    .withMessage('username must be at least 3 characters long')
    .bail()
    .isLength({ max: 15 })
    .withMessage('username must be at most 15 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const userByUsername = await User.findOne({
        where: { username: val, id: { [Op.ne]: req.user.id } },
      });
      if (userByUsername)
        throw new Error('Username already exists.');
      return true;
    }),
  body('phone')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('phone is required')
    .bail()
    .isLength({ min: 3 })
    .withMessage('phone must be at least 3 characters long')
    .bail()
    .isLength({ max: 15 })
    .withMessage('phone must be at most 15 characters long')
    .bail()
    .isNumeric()
    .withMessage('phone must be numeric')
    .bail()
    .isLength({ max: 15 })
    .withMessage('phone must be at most 15 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const userByPhone = await User.findOne({
        where: { phone: val, id: { [Op.ne]: req.user.id } },
      });
      if (userByPhone)
        throw new Error('Phone already exists.');
      return true;
    }),
  body('email')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('email is required')
    .bail()
    .isEmail()
    .withMessage('email must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userByEmail = await User.findOne({
        where: { email: val, id: { [Op.ne]: req.user.id } },
      });
      if (userByEmail)
        throw new Error('Email already exists.');
      return true;
    }),
  body('password')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('password is required')
    .bail()
    .isLength({ min: 6 })
    .withMessage('password must be at least 6 characters long'),
];

self.registerValidation = [
  body('nisn')
    .notEmpty()
    .withMessage('nisn is required')
    .bail()
    .isNumeric()
    .withMessage('nisn must be numeric')
    .bail()
    .isLength({ min: 10 })
    .withMessage('nisn must be at least 10 characters long')
    .bail()
    .isLength({ max: 10 })
    .withMessage('nisn must be at most 10 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const alumniByNisn = await Alumni.findOne({
        where: { nisn: val.toString() },
        transaction: req.transaction,
      });
      if (!alumniByNisn) throw new Error('NISN not registered at this school');
      return true;
    }),
  body('username')
    .notEmpty()
    .withMessage('username is required')
    .bail()
    .isLength({ min: 4 })
    .withMessage('username must be at least 4 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('username must be at most 20 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const userByUsername = await User.findOne({
        where: { username: val },
        transaction: req.transaction,
      });
      if (userByUsername) throw new Error('Username already exists');
      return true;
    }),
  body('first_name')
    .notEmpty()
    .withMessage('first name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('first name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('first name must be at most 20 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const lastName = req.body.last_name;
      const fullName = `${val} ${lastName}`;

      const alumniByFullName = await Alumni.findOne({
        where: { full_name: fullName },
        transaction: req.transaction,
      });
      if (!alumniByFullName)
        throw new Error('This name not registered at this school');

      return true;
    }),
  body('last_name')
    .notEmpty()
    .withMessage('last name is required')
    .bail()
    .isLength({ min: 2 })
    .withMessage('last name must be at least 2 characters long')
    .bail()
    .isLength({ max: 20 })
    .withMessage('last name must be at most 20 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const firstName = req.body.first_name;
      const fullName = `${firstName} ${val}`;

      const alumniByFullName = await Alumni.findOne({
        where: { full_name: fullName },
        transaction: req.transaction,
      });
      if (!alumniByFullName)
        throw new Error('This name not registered at this school');

      return true;
    }),
  body('email')
    .notEmpty()
    .withMessage('email is required')
    .bail()
    .isEmail()
    .withMessage('email must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userByEmail = await User.findOne({
        where: { email: val },
        transaction: req.transaction,
      });
      if (userByEmail) throw new Error('Email already exists');
      return true;
    }),
  body('phone')
    .notEmpty()
    .withMessage('phone is required')
    .bail()
    .isMobilePhone()
    .withMessage('phone must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const userByPhone = await User.findOne({
        where: { phone: val },
        transaction: req.transaction,
      });
      if (userByPhone) throw new Error('Phone already exists');
      return true;
    }),
  body('password')
    .notEmpty()
    .withMessage('password is required')
    .bail()
    .isLength({ min: 6 })
    .withMessage('password must be at least 6 characters long')
    .bail(),
];

self.uploadExcelValidation = [
  body('file')
    .custom(validateExcel)
    .bail()
    // Validate Excel
    .custom((_, { req }) => {
      if (!req.file) {
        throw new Error('File Excel wajib diupload');
      }

      const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const rows = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

      const errors = [];
      const cleanData = [];

      rows.forEach((row, index) => {
        const rowNumber = index + 2;
        const nisn = String(row['NISN'])?.trim();
        const full_name = typeof row['Nama Lengkap'] === 'string' ? row['Nama Lengkap'].trim() : '';
        const major = typeof row['Jurusan'] === 'string' ? row['Jurusan'].trim() : '';
        if (full_name.length < 2 || full_name.length > 100) {
          errors.push({ type: 'row', msg: `Row ${rowNumber}: Nama Lengkap must be 2–100 characters`, path: 'Nama Lengkap', location: 'file' });
        }
        if (cleanData.some(item => item.nisn === nisn)) {
          errors.push({ type: 'row', msg: `Row ${rowNumber}: duplicate NISN`, path: 'NISN', location: 'file' });
        }
        const start_date = row['Tanggal Masuk'];
        const end_date = row['Tanggal Lulus'];

        if (!/^\d{10}$/.test(nisn)) {
          errors.push({
            type: 'row',
            msg: `Row ${rowNumber}: NISN must be 10 digits`,
            path: 'NISN',
            location: 'file',
          });
        }

        if (!major) {
          errors.push({
            type: 'row',
            msg: `Row ${rowNumber}: Jurusan is required`,
            path: 'Jurusan',
            location: 'file',
          });
        }

        if (!moment(start_date, 'YYYY-MM-DD', true).isValid()) {
          errors.push({
            type: 'row',
            msg: `Row ${rowNumber}: Tanggal Masuk not valid (YYYY-MM-DD)`,
            path: 'Tanggal Masuk',
            location: 'file',
          });
        }

        if (!moment(end_date, 'YYYY-MM-DD', true).isValid()) {
          errors.push({
            type: 'row',
            msg: `Row ${rowNumber}: Tanggal Lulus not valid (YYYY-MM-DD)`,
            path: 'Tanggal Lulus',
            location: 'file',
          });
        }

        if (
          moment(start_date, 'YYYY-MM-DD', true).isValid() &&
          moment(end_date, 'YYYY-MM-DD', true).isValid() &&
          moment(start_date).isAfter(end_date)
        ) {
          errors.push({
            msg: `Row ${rowNumber}: Tanggal Masuk cannot be after Tanggal Lulus`,
          });
        }

        cleanData.push({ full_name, nisn, major, start_date, end_date });
      });

      if (!rows.length) errors.push({ msg: "Excel sheet is empty", path: "file", location: "file" });
      if (errors.length > 0) {
        req.excelErrors = errors;
        return true
      }

      req.cleanedExcelData = cleanData;

      return true;
    })
    .bail()
    // Validate NISN
    .custom(async (_, { req }) => {
      const data = req.cleanedExcelData;
      if (!data) return true;

      const nisnList = data.map((item) => item.nisn);
      const existing = await Alumni.findAll({
        where: { nisn: nisnList },
        attributes: ['nisn'],
      });

      if (existing.length > 0) {
        const taken = existing.map((e) => e.nisn).join(', ');
        throw new Error(`NISN has been taken: ${taken}`);
      }

      return true;
    }),
];

self.createAlumniValidation = [
  body('full_name')
    .notEmpty()
    .withMessage('full_name is required')
    .bail()
    .isString()
    .withMessage('full_name must be a string'),
  body('nisn')
    .notEmpty()
    .withMessage('nisn is required')
    .bail()
    .isNumeric()
    .withMessage('nisn must be numeric')
    .bail()
    .isLength({ min: 10 })
    .withMessage('nisn must be at least 10 characters long')
    .bail()
    .isLength({ max: 10 })
    .withMessage('nisn must be at most 10 characters long')
    .bail()
    .custom(async (val, { req }) => {
      const alumniByNisn = await Alumni.findOne({
        where: { nisn: val },
        transaction: req.transaction
      })
      if (alumniByNisn) throw new Error('NISN already exists');
      return true;
    }),
  body('major')
    .notEmpty()
    .withMessage('major is required')
    .bail(),
  body('start_date')
    .notEmpty()
    .withMessage('start date is required')
    .bail()
    .isDate()
    .withMessage('start date must be valid')
    .bail(),
  body('end_date')
    .notEmpty()
    .withMessage('end date is required')
    .bail()
    .isDate()
    .withMessage('end date must be valid')
    .bail(),
];

self.deleteAlumniValidation = [
  param('id')
    .notEmpty()
    .withMessage('id is required')
    .bail()
    .isUUID()
    .withMessage('id must be valid')
    .bail()
    .custom(async (val, { req }) => {
      const alumni = await Alumni.findOne({
        where: { id: val },
        transaction: req.transaction,
      });
      if (!alumni) throw new Error('Alumni not found');

      req.alumni = alumni;
      return true;
    }),
];

self.forgotPasswordValidation = [
  body("email")
    .isEmail()
    .withMessage("Invalid email address")
    .bail()
    .custom(async (val, { req }) => {
      const existingUser = await User.findOne({
        where: { email: val, deletedAt: null },
      });

      if (!existingUser) {
        throw new Error("Email not found!");
      }

      req.user = existingUser;
      return true;
    }),
];

self.verifyOtpValidation = [
  param("token")
    .notEmpty()
    .withMessage("Token is required")
    .bail()
    .custom(async (_, { req }) => {
      try {
        const decoded = jwt.verify(req.params.token, process.env.JWT_SECRET);
        req.user = decoded;
      } catch (err) {
        throw new Error(`Verification failed: ${err.message}`);
      }

      const resetRecord = await UserPasswordReset.findOne({
        where: {
          reset_token: req.params.token,
          otp_expired_at: { [Op.gt]: new Date() },
        },
      });

      if (!resetRecord) {
        throw new Error("Token was not found or has expired");
      }

      return true;
    }),
  body("otp")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits")
    .bail()
    .custom(async (val, { req }) => {
      const existingOtp = await UserPasswordReset.findOne({
        where: {
          user_id: req.user.id,
          otp: val,
        },
      });

      if (!existingOtp) {
        throw new Error("OTP invalid!");
      }

      return true;
    }),
];

self.resetPasswordValidation = [
  param("token")
    .notEmpty()
    .withMessage("Token is required")
    .bail()
    .custom(async (_, { req }) => {
      try {
        const decoded = jwt.verify(req.params.token, process.env.JWT_SECRET);
        req.user = decoded;
      } catch (err) {
        throw new Error(`Verification failed: ${err.message}`);
      }

      const resetRecord = await UserPasswordReset.findOne({
        where: {
          reset_token: req.params.token,
          otp_expired_at: { [Op.gt]: new Date() },
        },
      });

      if (!resetRecord) {
        throw new Error("The token was not found or has expired");
      }

      return true;
    }),
  body("otp")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits")
    .bail()
    .custom(async (val, { req }) => {
      const existingOtp = await UserPasswordReset.findOne({
        where: {
          user_id: req.user.id,
          otp: val,
        },
      });

      if (!existingOtp) {
        throw new Error("OTP invalid!");
      }

      return true;
    }),
  body("newPassword")
    .isString()
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters")
    .custom((val) => {
      if (val.includes(" ")) {
        throw new Error("Password must not contain spaces");
      }
      return true;
    }),
  body("passwordConfirmation").custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error("Password confirmation does not match password");
    }
    return true;
  }),
];

module.exports = self;
