'use strict';

const { hashPassword } = require('./lib/auth');

/**
 * Demo seed data so the system is immediately usable after `npm start`.
 * Runs only when the database has no users yet.
 */
function seedDemoData({ repos, services }) {
  if (repos.user.count() > 0) return;

  const mkUser = (fullName, email, affiliation, department, studentId, password, role) =>
    repos.user.create({
      fullName,
      email,
      affiliation,
      department,
      studentId,
      passwordHash: hashPassword(password),
      role,
    });

  const precious = mkUser('Precious Xyra Eco', 'student@csu.edu.ph', 'Student', 'BS Computer Science', '2023-00123', 'Student123!', 'student');
  const juan = mkUser('Juan Dela Cruz', 'juan@csu.edu.ph', 'Student', 'BS Information Systems', '2022-00456', 'Student123!', 'student');
  const ariel = mkUser('Ariel Salubre', 'personnel@csu.edu.ph', 'Staff', 'Office of Student Affairs', null, 'Personnel123!', 'personnel');
  const philip = mkUser('Philip Tan', 'admin@csu.edu.ph', 'Staff', 'ICT Office', null, 'Admin123!', 'admin');

  const lost = (user, input) => services.lostReport.create(user, input);
  const found = (user, input) => services.foundReport.create(user, input);

  found(juan, {
    title: 'Black Eastpak Backpack',
    category: 'Bag',
    description: 'Black backpack with a laptop sleeve, a red notebook and a blue ballpen inside. Zipper pull is broken on the front pocket.',
    location: 'Engineering Building lobby',
    dateOccurred: '2026-10-02',
    custodianInfo: 'Main Gate guard house',
  });

  const phone = found(precious, {
    title: 'Apple iPhone 13 (Blue)',
    category: 'Phone',
    description: 'Blue iPhone 13 with a clear case and a small crack on the screen protector. Lock screen shows a photo of a dog.',
    location: 'University Canteen',
    dateOccurred: '2026-10-05',
    custodianInfo: 'Office of Student Affairs (OSA)',
  });

  lost(precious, {
    title: 'Scientific Calculator (Casio fx-991EX)',
    category: 'Electronics',
    description: 'Casio fx-991EX ClassWiz calculator with a name sticker "P. Eco" on the back and a small scratch near the display.',
    location: 'Math Building, Room 204',
    dateOccurred: '2026-10-06',
  });

  found(ariel, {
    title: 'Student ID - Precious Xyra Eco',
    category: 'Wallet / ID',
    description: 'CSU student ID card belonging to Precious Xyra Eco, BS Computer Science. Found near the return counter.',
    location: 'University Library, 2nd floor',
    dateOccurred: '2026-10-07',
    custodianInfo: 'Library front desk',
  });

  lost(juan, {
    title: 'Stainless Steel Tumbler',
    category: 'Water Bottle',
    description: 'Silver insulated tumbler with a black lid and a sticker of a mountain on the side.',
    location: 'University Gymnasium',
    dateOccurred: '2026-10-08',
  });

  const keys = found(ariel, {
    title: 'Set of Keys with Green Keychain',
    category: 'Keys',
    description: 'Three keys on a ring with a green carabiner keychain. One key is labeled "Dorm 2".',
    location: 'Student parking lot',
    dateOccurred: '2026-10-09',
    custodianInfo: 'Security Office',
  });

  lost(precious, {
    title: 'Blue Umbrella',
    category: 'Umbrella',
    description: 'Navy blue folding umbrella with a wooden handle. Has a small tear on one panel.',
    location: 'Administration Building lobby',
    dateOccurred: '2026-10-10',
  });

  found(juan, {
    title: 'Gray Hoodie (Size M)',
    category: 'Clothing',
    description: 'Plain gray hoodie, size M, with a white drawstring and a ballpen mark on the left sleeve.',
    location: 'Covered Court',
    dateOccurred: '2026-10-11',
    custodianInfo: 'Covered Court caretaker',
  });

  // A pending claim, an approved claim and a returned item give the demo accounts
  // realistic dashboards to explore.
  services.claim.submit(juan, phone.id, {
    evidenceDescription: 'This is my phone. The lock screen photo is my dog, and the case has a sticker of a brown bear inside the clear cover.',
    serialNumber: 'FKP7Q8A2N1',
    identifyingMarks: 'Small crack on the screen protector, dog photo on the lock screen.',
  });

  const backpack = services.search.search({ q: 'Eastpak' }).items[0];
  const backpackClaim = services.claim.submit(precious, backpack.id, {
    evidenceDescription: 'The backpack is mine. It contains my red notebook with my name on the first page and the broken zipper pull I reported.',
    identifyingMarks: 'Broken front zipper pull, red notebook inside.',
  });
  services.review.review(ariel, backpackClaim.id, {
    decision: 'approved',
    notes: 'Contents matched the claimant\'s description during the turnover interview.',
  });

  const keysClaim = services.claim.submit(juan, keys.id, {
    evidenceDescription: 'The keys are mine. The green carabiner holds my dorm key labeled "Dorm 2".',
    identifyingMarks: 'Green carabiner keychain, key labeled Dorm 2.',
  });
  services.review.review(ariel, keysClaim.id, {
    decision: 'approved',
    notes: 'Claimant confirmed the dorm key tag at the Security Office.',
  });
  services.record.changeStatus(ariel, keys.id, 'returned', 'Keys turned over to the claimant.');

  services.audit.log(philip.id, 'SYSTEM_INITIALIZED', 'system', null, 'Demo data seeded for CSU FindHUB.');
}

module.exports = { seedDemoData };
