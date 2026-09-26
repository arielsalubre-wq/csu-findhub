'use strict';

const { str, date, oneOf } = require('../lib/validation');

const CATEGORIES = [
  'Electronics',
  'Phone',
  'Laptop / Tablet',
  'Bag',
  'Wallet / ID',
  'Keys',
  'Books / Notes',
  'Clothing',
  'Jewelry / Accessories',
  'Umbrella',
  'Water Bottle',
  'Sports Equipment',
  'Documents',
  'Other',
];

function referenceFor(prefix, id) {
  return `${prefix}-${new Date().getFullYear()}-${String(id).padStart(4, '0')}`;
}

function validateCommon(input) {
  return {
    title: str(input.title, 'Item title', { min: 3, max: 120 }),
    category: oneOf(input.category, CATEGORIES, 'Category'),
    description: str(input.description, 'Description', { min: 10, max: 2000 }),
    location: str(input.location, 'Location', { min: 2, max: 160 }),
    dateOccurred: date(input.dateOccurred, 'Date'),
  };
}

function createReport({ itemRepo, auditService, notificationService, user, type, fields }) {
  const id = itemRepo.create({ ...fields, type, reportedBy: user.id });
  itemRepo.setReference(id, referenceFor(type === 'lost' ? 'LST' : 'FND', id));
  const item = itemRepo.findById(id);

  auditService.log(
    user.id,
    type === 'lost' ? 'LOST_REPORT_CREATED' : 'FOUND_REPORT_CREATED',
    'item_report',
    id,
    `${item.referenceNo}: ${item.title}`
  );

  notificationService.notify(user.id, {
    title: `${type === 'lost' ? 'Lost' : 'Found'} item report submitted`,
    message: `Your report "${item.title}" was received with reference ${item.referenceNo}.`,
    link: `#/item/${id}`,
  });

  return item;
}

module.exports = { CATEGORIES, referenceFor, validateCommon, createReport };
