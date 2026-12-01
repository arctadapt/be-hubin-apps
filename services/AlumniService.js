const { Expertise, Education, Certification, WorkExperience, OrganizationExperience, Document, User, Apply, Job, Company } = require('../models');
const { createUserActivity } = require('./UserActivityService');
const {
  savePrivateFile,
  deletePrivateFile,
  readPrivateFile,
} = require('../middlewares/UploadFileMiddleware');
const HttpError = require('../utils/HttpError');

let self = {};

self.getProfileService = async (user, transaction) => {
  return await User.findOne({
    where: { id: user.id },
    attributes: ['id', 'username', 'first_name', 'last_name', 'phone', 'email'],
    include: [
      {
        association: 'alumni',
        attributes: [
          'id',
          'full_name',
          'nisn',
          'major',
          'start_date',
          'end_date',
        ],
        where: { deletedAt: null },
      },
      {
        association: 'expertises',
        where: { deletedAt: null },
        required: false,
      },
      {
        association: 'educations',
        where: { deletedAt: null },
        required: false,
      },
      {
        association: 'certifications',
        where: { deletedAt: null },
        required: false,
      },
      {
        association: 'work_experiences',
        where: { deletedAt: null },
        required: false,
      },
      {
        association: 'organization_experiences',
        where: { deletedAt: null },
        required: false,
      },
      {
        association: 'documents',
        attributes: [
          'id',
          'file_name',
          'file_path',
          'file_size',
          'mime_type',
          'type',
        ],
        where: { deletedAt: null },
        required: false,
      },
    ],
    transaction,
  });
};

self.createUserExpertise = async (user, payload, transaction) => {
  const expertise = await Expertise.create(payload, { transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} created an expertise at ${new Date()}`,
  }, transaction);

  return expertise;
};

self.updateUserExpertise = async (user, expertise, payload,transaction) => {
  expertise.name = payload.name;
  await expertise.save({ transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} updated expertise at ${new Date()}`,
  }, transaction);

  return expertise;
};

self.deleteUserExpertise = async (user, expertise, transaction) => {
  try {
    expertise.deletedAt = new Date();
    await expertise.save({ transaction });

    await createUserActivity(
      {
        user_id: expertise.user_id,
        activity_name: `${user.username} deleted an expertise at ${new Date()}`,
      },
      transaction
    );

    return expertise;
  } catch (error) {
    throw error;
  }
};

self.createUserEducation = async (user, payload, transaction) => {
  const education = await Education.create(payload, { transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} created an education at ${new Date()}`,
  }, transaction);

  return education;
};

self.updateUserEducation = async (user, education, payload, transaction) => {
  education.level_education = payload.level_education;
  education.major = payload.major;
  education.institution = payload.institution;
  education.start_date = payload.start_date;
  education.end_date = payload.end_date;
  education.description = payload.description;
  await education.save({ transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} updated an education at ${new Date()}`
  }, transaction);

  return education;
};

self.deleteUserEducation = async (user, education, transaction) => {
  try {
    education.deletedAt = new Date();
    await education.save({ transaction });

    await createUserActivity(
      {
        user_id: user.id,
        activity_name: `${user.username} deleted an education at ${new Date()}`,
      },
      transaction
    );

    return education;
  } catch (error) {
    
    throw error;
  }
};

self.createUserCertification = async (user, payload, transaction) => {
  const certification = await Certification.create(payload, { transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} created a certification at ${new Date()}`,
  }, transaction);

  return certification;
};

self.updateUserCertification = async (user, certification, payload, transaction) => {
  certification.name = payload.name;
  certification.description = payload.description;
  certification.institution = payload.institution;
  certification.start_date = payload.start_date;
  certification.end_date = payload.end_date;
  await certification.save({ transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} updated a certification at ${new Date()}`,
  }, transaction);

  return certification;
};

self.deleteUserCertification = async (user, certification, transaction) => {
  try {
    certification.deletedAt = new Date();
    await certification.save({ transaction });

    await createUserActivity(
      {
        user_id: certification.user_id,
        activity_name: `${user.username} deleted an certification at ${new Date()}`,
      },
      transaction
    );

    return certification;
  } catch (error) {
    throw error;
  }
};

self.createUserWorkExperience = async (user, payload, transaction) => {
  const experience = await WorkExperience.create(payload, { transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} created a work experience at ${new Date()}`,
  }, transaction);

  return experience;
};

self.updateUserWorkExperience = async (user, workExperience, payload, transaction) => {
  workExperience.position = payload.position;
  workExperience.company_name = payload.company_name;
  workExperience.description = payload.description;
  workExperience.start_date = payload.start_date;
  workExperience.end_date = payload.end_date;
  workExperience.isContributing = payload.isContributing;

  await workExperience.save({ transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} updated a work experience at ${new Date()}`
  }, transaction);

  return workExperience;
};

self.deleteUserWorkExperience = async (user, workExperience, transaction) => {
  try {
    workExperience.deletedAt = new Date();
    await workExperience.save({ transaction });

    await createUserActivity(
      {
        user_id: workExperience.user_id,
        activity_name: `${user.username} deleted a work experience at ${new Date()}`,
      },
      transaction
    );

    return workExperience;
  } catch (error) {
    throw error;
  }
};

self.createUserOrganizationExperience = async (user, payload, transaction) => {
  const created = await OrganizationExperience.create(payload, { transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} created an organization experience at ${new Date()}`
  }, transaction);

  return created;
};

self.updateUserOrganizationExperience = async (user, existingData, payload, transaction) => {
  await existingData.update(payload, { transaction });

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} updated an organization experience at ${new Date()}`
  }, transaction);

  return existingData;
};

self.deleteUserOrganizationExperience = async (user, organizationExperience, transaction) => {
  await organizationExperience.update(
    { deletedAt: new Date() },
    { transaction }
  );

  await createUserActivity({
    user_id: user.id,
    activity_name: `${user.username} deleted an organization experience at ${new Date()}`
  }, transaction);

  return organizationExperience;
};

self.createUserDocument = async (req, { user_id, type, file }) => {
  if (!file) throw HttpError.badRequest("No file uploaded");

  const filePath = await savePrivateFile(file.buffer, file.originalname, req);

  const newDocument = await Document.create({
    user_id,
    file_name: file.originalname,
    file_path: filePath,
    file_size: file.size,
    mime_type: file.mimetype,
    type,
  }, { transaction: req.transaction });

  await createUserActivity(
    {
      user_id,
      activity_name: `${req.user.username} uploaded a document at ${new Date()}`,
    },
    req.transaction
  );

  return newDocument;
};

// Pemilik, Admin, dan Hubin boleh akses. Company hanya jika dokumen dilampirkan pada lamaran aktif (belum dihapus) ke lowongannya.
const canAccessDocument = async (user, document) => {
  if (user.id === document.user_id) return true;
  if (['Admin', 'Hubin'].includes(user.role)) return true;
  if (user.role !== 'Company') return false;

  const apply = await Apply.findOne({
    where: { deletedAt: null },
    include: [
      {
        model: Document,
        as: 'documents',
        where: { id: document.id, deletedAt: null },
        through: { attributes: [], where: { deletedAt: null } },
        attributes: ['id'],
      },
      {
        model: Job,
        as: 'job',
        required: true,
        attributes: ['id'],
        include: [
          {
            model: Company,
            as: 'company',
            where: { user_id: user.id },
            attributes: ['id'],
          },
        ],
      },
    ],
    subQuery: false,
  });

  return !!apply;
};

self.getUserDocumentFile = async (user, document) => {
  if (!(await canAccessDocument(user, document))) {
    throw HttpError.forbidden();
  }

  return readPrivateFile(document.file_path);
};

self.updateUserDocument = async (req, { id, type, file }) => {
  const document = req.document;

  if (!document) {
    throw new Error("Document not found in request context");
  }

  const previousFilePath = document.file_path;
  const transaction = req.transaction;
  let updatedPayload = {};

  if (file) {
    // File baru ditulis lebih dulu (dihapus lagi bila rollback); file lama baru dihapus setelah commit
    const newPath = await savePrivateFile(file.buffer, file.originalname, req);

    updatedPayload = {
      file_name: file.originalname,
      file_path: newPath,
      file_size: file.size,
      mime_type: file.mimetype,
    };
  }

  if (type) {
    updatedPayload.type = type;
  }

  await document.update(updatedPayload, { transaction });

  const user = req.user;
  await createUserActivity(
    {
      user_id: user.id,
      activity_name: `${user.username} updated a document at ${new Date()}`,
    },
    transaction
  );

  if (file && previousFilePath) {
    req.afterCommit(() => deletePrivateFile(previousFilePath));
  }

  return document;
};

self.deleteUserDocument = async (req, { id }) => {
  const document = req.document;
  const user = req.user;
  const transaction = req.transaction;

  await document.update({ deletedAt: new Date() }, { transaction });

  await createUserActivity(
    {
      user_id: document.user_id,
      activity_name: `${user.username} deleted a document at ${new Date()}`,
    },
    transaction
  );

  // File fisik dihapus hanya setelah penghapusan di database ter-commit
  if (document.file_path) {
    req.afterCommit(() => deletePrivateFile(document.file_path));
  }

  return document;
};

module.exports = self;
