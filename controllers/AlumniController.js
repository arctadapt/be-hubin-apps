const {
  createUserExpertise,
  updateUserExpertise,
  deleteUserExpertise,
  createUserEducation,
  updateUserEducation,
  deleteUserEducation,
  createUserCertification,
  updateUserCertification,
  deleteUserCertification,
  createUserWorkExperience,
  updateUserWorkExperience,
  deleteUserWorkExperience,
  createUserOrganizationExperience,
  updateUserOrganizationExperience,
  deleteUserOrganizationExperience,
  createUserDocument,
  updateUserDocument,
  deleteUserDocument,
  getUserDocumentFile,
  getProfileService
} = require("../services/AlumniService");

const HttpError = require("../utils/HttpError");

let self = {};

self.getProfile = async (req, res, next) => {
  try {
    const result = await getProfileService(req.user, req.transaction);
    res.sendSuccess(result, 'Profile data retrieved successfully');
  } catch (error) {
    next(error);
  }
};

self.createUserExpertise = async (req, res, next) => {
  try {
    const user = req.user;

    const expertise = await createUserExpertise(
      user,
      {
        user_id: user.id,
        name: req.body.name,
      },
      req.transaction
    );

    res.sendSuccess(expertise, "Expertise created successfully", 201);
  } catch (error) {
    next(error);
  }
};

self.updateUserExpertise = async (req, res, next) => {
  try {
    const updated = await updateUserExpertise(
      req.user,
      req.expertise,
      req.body,
      req.transaction
    );
    res.sendSuccess(updated, "Expertise updated successfully");
  } catch (error) {
    next(error);
  }
};

self.deleteUserExpertise = async (req, res, next) => {
  try {
    const deleted = await deleteUserExpertise(
      req.user,
      req.expertise,
      req.transaction
    );
    return res.sendSuccess(deleted, "Expertise deleted successfully");
  } catch (error) {
    next(error);
  }
};

self.createUserEducation = async (req, res, next) => {
  try {
    const user = req.user;
    const data = req.body;
    const transaction = req.transaction;

    const created = await createUserEducation(
      user,
      {
        user_id: user.id,
        ...data,
      },
      transaction
    );

    res.sendSuccess(created, "Education created successfully", 201);
  } catch (error) {
    next(error);
  }
};

self.updateUserEducation = async (req, res, next) => {
  try {
    const updated = await updateUserEducation(
      req.user,
      req.education,
      req.body,
      req.transaction
    );
    res.sendSuccess(updated, "Education updated successfully");
  } catch (error) {
    next(error);
  }
};

self.deleteUserEducation = async (req, res, next) => {
  try {
    const deleted = await deleteUserEducation(
      req.user,
      req.education,
      req.transaction
    );
    return res.sendSuccess(deleted, "Education deleted successfully");
  } catch (error) {
    next(error);
  }
};

self.createUserCertification = async (req, res, next) => {
  try {
    const user = req.user;
    const data = req.body;
    const transaction = req.transaction;

    const created = await createUserCertification(
      user,
      {
        user_id: user.id,
        ...data,
      },
      transaction
    );

    res.sendSuccess(created, 'Certification created successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.updateUserCertification = async (req, res, next) => {
  try {
    const updated = await updateUserCertification(
      req.user,
      req.certification,
      req.body,
      req.transaction
    );
    res.sendSuccess(updated, 'Certification updated successfully');
  } catch (error) {
    next(error);
  }
};

self.deleteUserCertification = async (req, res, next) => {
  try {
    const deleted = await deleteUserCertification(
      req.user,
      req.certification,
      req.transaction
    );
    return res.sendSuccess(deleted, "Certification deleted successfully");
  } catch (error) {
    next(error);
  }
};

self.createUserWorkExperience = async (req, res, next) => {
  try {
    const user = req.user;
    const data = req.body;
    const transaction = req.transaction;

    const created = await createUserWorkExperience(
      user,
      {
        user_id: user.id,
        ...data,
      },
      transaction
    );

    res.sendSuccess(created, 'Work experience created successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.updateUserWorkExperience = async (req, res, next) => {
  try {
    const updated = await updateUserWorkExperience(
      req.user,
      req.workExperience,
      req.body,
      req.transaction
    );
    res.sendSuccess(updated, 'Work experience updated successfully');
  } catch (error) {
    next(error);
  }
};

self.deleteUserWorkExperience = async (req, res, next) => {
  try {
    const deleted = await deleteUserWorkExperience(
      req.user,
      req.workExperience,
      req.transaction
    );
    return res.sendSuccess(deleted, "Work experience deleted successfully");
  } catch (error) {
    next(error);
  }
};

self.createUserOrganizationExperience = async (req, res, next) => {
  try {
    const user = req.user;
    const data = req.body;
    const transaction = req.transaction;

    const created = await createUserOrganizationExperience(
      user,
      {
        user_id: user.id,
        ...data,
      },
      transaction
    );

    res.sendSuccess(created, 'Organization experience created successfully', 201);
  } catch (error) {
    next(error);
  }
};

self.updateUserOrganizationExperience = async (req, res, next) => {
  try {
    const updated = await updateUserOrganizationExperience(
      req.user,
      req.organization_experience,
      req.body,
      req.transaction
    );
    res.sendSuccess(updated, 'Organization experience updated successfully');
  } catch (error) {
    next(error);
  }
};

self.deleteUserOrganizationExperience = async (req, res, next) => {
  try {
    const deleted = await deleteUserOrganizationExperience(
      req.user,
      req.organizationExperience,
      req.transaction
    );
    return res.sendSuccess(deleted, 'Organization experience deleted successfully');
  } catch (error) {
    next(error);
  }
};

self.createUserDocument = async (req, res, next) => {
  const user_id = req.user.id;
  const { type } = req.body;

  try {
    const newDocument = await createUserDocument(req, {
      user_id,
      type,
      file: req.file,
    });

    res.sendSuccess(newDocument, "Document created successfully", 201);
  } catch (err) {
    next(err);
  }
};

self.updateUserDocument = async (req, res, next) => {
  const { type } = req.body;
  const { id } = req.params;

  try {
    const updated = await updateUserDocument(req, {
      id,
      type,
      file: req.file,
    });

    res.sendSuccess(updated, "Document updated successfully");
  } catch (err) {
    next(err);
  }
};

self.getUserDocumentFile = async (req, res, next) => {
  try {
    const file = await getUserDocumentFile(req.user, req.document);
    res.set('Cache-Control', 'private, no-store');
    res.attachment(req.document.file_name);
    res.type(req.document.mime_type).send(file);
  } catch (err) {
    next(err);
  }
};

self.deleteUserDocument = async (req, res, next) => {
  const { id } = req.params;

  try {
    const deleted = await deleteUserDocument(req, { id });

    res.sendSuccess(deleted, "Document deleted successfully");
  } catch (err) {
    next(err);
  }
};

module.exports = self;
