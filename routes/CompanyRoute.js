const express = require('express');
const router = express.Router();
const CompanyController = require('../controllers/CompanyController');
const { authenticate, authorize } = require('../middlewares/AuthMiddleware');
const { getCompanyValidation, updateCompanyProfileValidation } = require('../validations/CompanyValidation');
const { validatePayload } = require('../validations');
const dbTransaction = require('../middlewares/DBTransactionMiddleware');
const { upload } = require('../middlewares/UploadFileMiddleware');

router.get(
    '/:id',
    authenticate,
    authorize(['Company']),
    dbTransaction,
    getCompanyValidation,
    validatePayload,
    CompanyController.getUserCompany
)

router.put(
    '/:id',
    authenticate,
    authorize(['Company']),
    upload.single('company_logo'),
    dbTransaction,
    updateCompanyProfileValidation,
    validatePayload,
    CompanyController.updateUserCompany
);

module.exports = router;