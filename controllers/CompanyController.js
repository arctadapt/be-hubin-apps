const { Company } = require('../models');
const { getUserWithCompany, updateCompanyProfile } = require('../services/CompanyService');
const { saveFile, deleteFileByUrl } = require('../middlewares/UploadFileMiddleware');

let self = {};

self.getUserCompany = async (req, res, next) => {
    try {
        const userId = req.user.id; 
        const result = await getUserWithCompany(userId, req.transaction);
        res.sendSuccess(result, 'Company data retrieved successfully');
    } catch (error) {
        next(error);
    }
}

self.updateUserCompany = async (req, res, next) => {
  try {
    const user = req.user; 
    const company = req.company;

    let company_logo;

    if (req.file) {
      company_logo = await saveFile(req.file.buffer, req.file.originalname, req);
      req.currentFile = company_logo;
    }

    const { updatedCompany, previousCompanyLogo } = await updateCompanyProfile(
      company,
      { ...req.body, company_logo },
      user,
      req.transaction
    );

    if (req.file && previousCompanyLogo) {
      req.afterCommit(() => deleteFileByUrl(previousCompanyLogo));
    }

    res.sendSuccess(updatedCompany, 'Company profile updated successfully');
  } catch (error) {
    next(error);
  }
};



module.exports = self;