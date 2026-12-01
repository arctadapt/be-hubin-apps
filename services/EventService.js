const { Event } = require('../models');
const { createUserActivity } = require('../services/UserActivityService');
const { EventParticipant } = require('../models');
const { getPagination, searchCondition } = require('../utils/Pagination');
const HttpError = require('../utils/HttpError');

let self = {};

self.createEvent = async (user, payload, transaction) => {
  try {
    const newEvent = await Event.create(
      { ...payload, user_id: user?.id },
      { transaction }
    );

    await createUserActivity(
      {
        user_id: user?.id,
        activity_name: `${user?.username} created event at ${new Date()}`,
      },
      transaction
    );

    return newEvent;
  } catch (error) {
    throw error;
  }
};

self.getEvents = async (query) => {
  return await Event.findAndCountAll({
    where: {
      deletedAt: null,
      ...searchCondition(query.search, ['title']),
    },
    order: [['createdAt', 'DESC']],
    ...getPagination(query),
  });
};

self.softDeleteEvent = async (user, event, transaction) => {
  try {
    event.deletedAt = new Date();
    await event.save({ transaction });

    await createUserActivity(
      {
        user_id: user?.id,
        activity_name: `${user?.username} deleted event at ${new Date()}`,
      },
      transaction
    );
  } catch (error) {
    throw error;
  }
};

self.updateEvent = async (user, event, payload, transaction) => {
  try {
    await event.update(payload, { transaction });

    await createUserActivity(
      {
        user_id: user?.id,
        activity_name: `${user?.username} updated event at ${new Date()}`,
      },
      transaction
    );

    return event;
  } catch (error) {
    throw error;
  }
};

self.createEventParticipant = async (user, payload, transaction) => {
  try {
    const eventId = payload.event_id;
    const userId = user.id;

    const newEventParticipant = await EventParticipant.create(
      {
        user_id: userId,
        event_id: eventId,
        unique_code: `${eventId}|${userId}`,
      },
      { transaction }
    );

    await createUserActivity(
      {
        user_id: userId,
        activity_name: `${user?.username} joined event at ${new Date()}`,
      },
      transaction
    );

    return newEventParticipant;
  } catch (error) {
    throw error;
  }
};

self.getEventParticipants = async (event, query, transaction) => {
  const [eventData, participants, count] = await Promise.all([
    Event.findOne({
      where: {
        id: event.id,
        deletedAt: null,
      },
      include: [
        {
          association: 'created_by',
          attributes: [
            'id',
            'username',
            'first_name',
            'last_name',
            'phone',
            'email',
          ],
        },
      ],
      transaction,
    }),
    event.getParticipants({
      attributes: [
        'id',
        'username',
        'first_name',
        'last_name',
        'phone',
        'email',
      ],
      joinTableAttributes: ['presence'],
      include: [
        {
          association: 'alumni',
          attributes: ['nisn', 'major', 'start_date', 'end_date'],
        },
      ],
      ...getPagination(query),
      transaction,
    }),
    event.countParticipants({ transaction }),
  ]);

  return { rows: { ...eventData.toJSON(), participants }, count };
};

self.getUserParticipatedEvents = async (user, transaction) => {
  return await Event.findAll({
    include: [
      {
        association: 'participants',
        attributes: ['username'],
        where: { id: user.id },
        through: {
          attributes: ['presence'],
        },
      },
    ],
    transaction,
  });
};

self.deleteEvents = async (id) => {
  const event = await Event.findByPk(id);
  if (!event) {
    throw HttpError.notFound('Event not found');
  }
  await event.destroy();
  return event;
};

self.deleteEventParticipant = async (user, eventParticipant, transaction) => {
  try {
    await eventParticipant.destroy({ transaction });

    await createUserActivity(
      {
        user_id: user.id,
        activity_name: `${user?.username} left event at ${new Date()}`,
      },
      transaction
    );

    return eventParticipant;
  } catch (error) {
    throw error;
  }
};

self.updateEventParticipant = async (
  user,
  eventParticipant,
  payload,
  transaction
) => {
  try {
    eventParticipant.presence = payload.presence;
    await eventParticipant.save({ transaction });

    await createUserActivity(
      {
        user_id: user.id,
        activity_name: `${user?.username} updated event at ${new Date()}`,
      },
      transaction
    );

    return eventParticipant;
  } catch (error) {
    throw error;
  }
};

module.exports = self;
