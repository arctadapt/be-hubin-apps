const {
  Company,
  Category,
  Job,
  JobQuestion,
  Apply,
  UserAnswer,
  ApplyDocument,
  User,
  JobWishlist,
  sequelize
} = require('../models');
const { Op, UniqueConstraintError } = require('sequelize');
const { createUserActivity } = require('./UserActivityService');
const { createNotification, NOTIFICATION_TYPE } = require('./NotificationService');
const { getPagination, searchCondition } = require('../utils/Pagination');
const { canTransitionApplyStatus } = require('../utils/ApplyStatus');
const HttpError = require('../utils/HttpError');
const JOB_QUESTION_INCLUDE = {
  model: JobQuestion,
  as: 'jobQuestions',
  attributes: ['id', 'title'],
  where: { deletedAt: null },
  required: false,
};

const JOB_UPDATABLE_FIELDS = [
  'category_id',
  'title',
  'position',
  'description',
  'requirement',
  'placement',
  'salary',
  'start_date',
  'end_date',
  'isActive',
];

// Filter lowongan hanya dipakai jika dikirim oleh client
const getJobFilter = (query) => {
  const filter = {};

  if (query.category_id) filter.category_id = query.category_id;
  if (query.company_id) filter.company_id = query.company_id;
  if (query.placement) filter.placement = query.placement;
  if (query.is_active !== undefined) filter.isActive = query.is_active === 'true';

  return filter;
};

let self = {};

self.getCategories = async (query) => {
  return await Category.findAndCountAll({
    where: {
      deletedAt: null,
      ...searchCondition(query.search, ['category_name']),
    },
    order: [['createdAt', 'DESC']],
    ...getPagination(query),
  });
};

self.getCategoriesById = async (id) => {
  return await Category.findOne({
    where: {
      id,
      deletedAt: null,
    },
  });
};

self.createCategory = async (user, payload, transaction) => {
  const category = await Category.create(payload, { transaction });

  const activityPayload = {
    user_id: user.id,
    activity_name: `Created a new category "${category.category_name}"`,
  };

  await createUserActivity(activityPayload, transaction);

  return category;
};

self.updateCategory = async (user, category, payload, transaction) => {
  try {
    const updatedCategory = await category.update(payload, { transaction });
    const activityPayload = {
      user_id: user.id,
      activity_name: `Updated category "${updatedCategory.category_name}"`,
    };
    await createUserActivity(activityPayload, transaction);
    return updatedCategory;
  } catch (error) {
    throw error;
  }
};

self.deleteCategory = async (user, category, transaction) => {
  try {
    category.deletedAt = new Date();
    await category.save({ transaction });
    const activityPayload = {
      user_id: user.id,
      activity_name: `Deleted category "${category.category_name}"`,
    };
    await createUserActivity(activityPayload, transaction);
    return category;
  } catch (error) {
    throw error;
  }
};

self.getAllJobs = async (query) => {
  return await Job.findAndCountAll({
    include: [
      JOB_QUESTION_INCLUDE,
    ],
    where: {
      deletedAt: null,
      ...getJobFilter(query),
      ...searchCondition(query.search, ['title', 'position', 'description']),
    },
    order: [['createdAt', 'DESC']],
    distinct: true,
    ...getPagination(query),
  });
};

self.getJobById = async (id) => {
  return await Job.findOne({
    where: { id, deletedAt: null },
    include: [
      JOB_QUESTION_INCLUDE,
    ],
  });
};

self.createJob = async (user, jobData, transaction) => {
  const company = await Company.findOne({
    where: { user_id: user.id },
    transaction,
  });

  const job = await Job.create(
    {
      ...jobData,
      user_id: user.id,
      company_id: company.id,
    },
    { transaction }
  );

  await createUserActivity(
    {
      user_id: user.id,
      activity_name: `Created a new job "${job.title}"`,
    },
    transaction
  );

  return job;
};

self.createJobQuestions = async (user, jobId, questions, transaction) => {
  const job = await Job.findByPk(jobId, { transaction });
  if (!job) throw HttpError.notFound('Job not found');

  const mapped = questions.map((q) => ({
    job_id: jobId,
    title: q.title,
  }));

  const activityPayload = {
    user_id: user.id,
    activity_name: `Added questions to job "${job.title}"`,
  };

  await createUserActivity(activityPayload, transaction);

  return await JobQuestion.bulkCreate(mapped, { transaction });
};

self.updateJob = async (user, job, jobData, transaction) => {
  try {
    await job.update(jobData, { fields: JOB_UPDATABLE_FIELDS, transaction });

    const activityPayload = {
      user_id: user.id,
      activity_name: `Updated job "${job.title}"`,
    };

    await createUserActivity(activityPayload, transaction);

    return job;
  } catch (error) {
    throw error;
  }
};

self.updateJobQuestions = async (
  user,
  questionInstance,
  payload,
  transaction
) => {
  questionInstance.title = payload.title;
  await questionInstance.save({ transaction });

  const job = await Job.findByPk(questionInstance.job_id, { transaction });

  await createUserActivity(
    {
      user_id: user.id,
      activity_name: `Updated job question for job "${job?.title}"`,
    },
    transaction
  );

  return questionInstance;
};

self.deleteJob = async (user, job, transaction) => {
  try {
    job.deletedAt = new Date();
    await job.save({ transaction });

    const activityPayload = {
      user_id: user.id,
      activity_name: `Deleted job "${job.title}"`,
    };

    await createUserActivity(activityPayload, transaction);

    return job;
  } catch (error) {
    throw error;
  }
};

self.deleteJobQuestion = async (user, question, transaction) => {
  try {
    question.deletedAt = new Date();
    await question.save({ transaction });

    const job = await Job.findByPk(question.job_id, { transaction });

    const activityPayload = {
      user_id: user.id,
      activity_name: `Deleted question for job "${job?.title}"`,
    };

    await createUserActivity(activityPayload, transaction);

    return question;
  } catch (error) {
    throw error;
  }
};

self.createApplyService = async (user, payload, transaction) => {
  const { job, user_answers = [], documents = [] } = payload;

  try {
    const newApply = await Apply.create(
      {
        job_id: job.id,
        user_id: user.id,
      },
      { transaction }
    );

    const newUserAnswerPayload = user_answers.map((data) => ({
      apply_id: newApply.id,
      ...data,
    }));

    const newApplyDocumentPayload = documents.map((data) => ({
      apply_id: newApply.id,
      ...data,
    }));

    const [newUserAnswerData, newApplyDocumentData] = await Promise.all([
      UserAnswer.bulkCreate(newUserAnswerPayload, { transaction }),
      ApplyDocument.bulkCreate(newApplyDocumentPayload, { transaction }),
    ]);

    const activityPayload = {
      user_id: user.id,
      activity_name: `${user.username} create apply to ${job.title}`,
    };
    await createUserActivity(activityPayload, transaction);

    const result = {
      apply: newApply,
      user_answers: newUserAnswerData,
      documents: newApplyDocumentData,
    };

    return result;
  } catch (error) {
    // Dua request bersamaan lolos validasi: unique index database yang menjadi penjaga terakhir
    if (error instanceof UniqueConstraintError) {
      throw HttpError.conflict('You have already applied for this job');
    }

    throw error;
  }
};

// Row lock (SELECT ... FOR UPDATE) membuat dua perubahan status bersamaan berjalan bergantian,
// sehingga validasi alur status selalu memakai status terbaru dari database.
self.updateApplyStatus = async (user, apply, status, transaction) => {
  const lockedApply = await Apply.findOne({
    where: { id: apply.id, deletedAt: null },
    lock: transaction.LOCK.UPDATE,
    transaction,
  });
  if (!lockedApply) throw HttpError.notFound('Apply not found');

  if (!canTransitionApplyStatus(lockedApply.status, status)) {
    throw HttpError.conflict(
      `Cannot change apply status from '${lockedApply.status}' to '${status}'`
    );
  }

  await lockedApply.update({ status }, { transaction });

  const job = await Job.findByPk(lockedApply.job_id, {
    attributes: ['id', 'title'],
    transaction,
  });

  await Promise.all([
    createUserActivity(
      {
        user_id: user.id,
        activity_name: `${user.username} set apply status to ${status}`,
      },
      transaction
    ),
    createNotification(
      {
        user_id: lockedApply.user_id,
        type: NOTIFICATION_TYPE.APPLY_STATUS,
        title: 'Status lamaran diperbarui',
        message: `Status lamaran Anda untuk lowongan "${job?.title}" kini ${status}`,
        data: { apply_id: lockedApply.id, job_id: lockedApply.job_id, status },
      },
      transaction
    ),
  ]);

  return lockedApply;
};

self.getApplyByUserService = async (user, query, transaction) => {
  return await Apply.findAndCountAll({
    where: { user_id: user.id, deletedAt: null },
    attributes: ['id', 'status', 'createdAt'],
    include: [
      {
        association: 'job',
        attributes: ['id', 'title', 'salary', 'position', 'placement', 'description'],
      },
      {
        association: 'answers',
        attributes: ['id', 'title'],
        through: { attributes: ['answer'], where: { deletedAt: null } },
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
        through: { attributes: [], where: { deletedAt: null } },
        where: { deletedAt: null },
        required: false,
      },
    ],
    order: [['createdAt', 'DESC']],
    distinct: true,
    ...getPagination(query),
    transaction,
  });
};

self.getApplyByJobService = async (job, query, transaction) => {
  return await Apply.findAndCountAll({
    where: { job_id: job.id, deletedAt: null },
    attributes: ['id', 'status'],
    include: [
      {
        association: 'user',
        attributes: [
          'id',
          'username',
          'first_name',
          'last_name',
          'phone',
          'email',
        ],
      },
      {
        association: 'answers',
        attributes: ['id', 'title'],
        through: { attributes: ['answer'], where: { deletedAt: null } },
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
        through: { attributes: [], where: { deletedAt: null } },
        where: { deletedAt: null },
        required: false,
      },
    ],
    order: [['createdAt', 'DESC']],
    distinct: true,
    ...getPagination(query),
    transaction,
  });
};

self.getApplyByJobUserDetailService = async (job, user, transaction) => {
  const [userData, applyData] = await Promise.all([
    User.findOne({
      where: { id: user.id },
      attributes: [
        'id',
        'username',
        'first_name',
        'last_name',
        'phone',
        'email',
      ],
      include: [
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
      ],
      transaction,
    }),
    Apply.findOne({
      where: { job_id: job.id, user_id: user.id, deletedAt: null },
      attributes: ['id', 'status'],
      include: [
        {
          association: 'answers',
          attributes: ['id', 'title'],
          through: { attributes: ['answer'], where: { deletedAt: null } },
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
          through: { attributes: [], where: { deletedAt: null } },
          where: { deletedAt: null },
          required: false,
        },
      ],
      transaction,
    }),
  ]);

  return { ...userData?.dataValues, apply: applyData?.dataValues };
};

self.deleteUserAnswerService = async (apply, question, transaction) => {
  return await UserAnswer.update(
    { deletedAt: new Date() },
    {
      where: {
        apply_id:  apply.id,
        job_question_id: question.id,
        deletedAt: null,
      },
      transaction,
    }
  );
};

self.deleteApplyDocumentService = async (apply, document, transaction) => {
  return await ApplyDocument.update(
    { deletedAt: new Date() },
    {
      where: {
        apply_id: apply.id,
        document_id: document.id,
        deletedAt: null,
      },
      transaction,
    }
  );
};

self.deleteApplyService = async (apply, transaction) => {
  return await Apply.update(
    { deletedAt: new Date() },
    {
      where: {
        id: apply.id,
        deletedAt: null,
      },
      transaction,
    }
  );
};

self.toggleJobWishlistService = async (user, job, transaction) => {
  try {
    const existingWishlist = await JobWishlist.findOne({
      where: {
        user_id: user.id,
        job_id: job.id,
      },
      transaction,
    });

    const activityPayload = {
      user_id: user.id,
    };

    if (existingWishlist) {
      const destroyPromise = existingWishlist.destroy({ transaction });
      activityPayload.activity_name = `Removed job "${job.title}" from wishlist`;

      await Promise.all([
        destroyPromise,
        createUserActivity(activityPayload, transaction),
      ]);

      return {};
    }

    const createPromise = JobWishlist.create(
      {
        user_id: user.id,
        job_id: job.id,
      },
      { transaction }
    );
    activityPayload.activity_name = `Added job "${job.title}" to wishlist`;

    const [newWishlist, _] = await Promise.all([
      createPromise,
      createUserActivity(activityPayload, transaction),
    ]);

    return newWishlist;
  } catch (error) {
    throw error;
  }
};

self.getWishlistService = async (user, query, transaction) => {
  const wishlistJobIds = sequelize.literal(
    `(SELECT job_id FROM job_wishlists WHERE user_id = ${sequelize.escape(user.id)})`
  );

  return await Job.findAndCountAll({
    where: { deletedAt: null, id: { [Op.in]: wishlistJobIds } },
    order: [['createdAt', 'DESC']],
    ...getPagination(query),
    transaction,
  });
};

module.exports = self;
