// Fake data for building the UI before the real API exists.
// Field names match the MongoDB models.

export const members = [
  { _id: "64b0000000000000000000a1", name: "Peter Ashraf" },
  { _id: "64b0000000000000000000a2", name: "Sara Ali" },
  { _id: "64b0000000000000000000a3", name: "Omar Hassan" },
];

export const board = {
  _id: "64b000000000000000000002",
  title: "Team 44 Project",
  background: "#0079bf",
  owner: members[0]._id,
  members,
};

export const lists = [
  { _id: "64b000000000000000000001", title: "To Do", board: board._id, position: 1000 },
  { _id: "64b000000000000000000003", title: "In Progress", board: board._id, position: 2000 },
  { _id: "64b000000000000000000004", title: "Done", board: board._id, position: 3000 },
];