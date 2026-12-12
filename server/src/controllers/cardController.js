import Card from "../models/Card.js";

export const getCards = async (req, res) => {
  try {
    const cards = await Card.find({ list: req.query.list }).sort("position");
    res.json(cards);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const createCard = async (req, res) => {
  try {
    const { title, list, board } = req.body;
    if (!title || !list || !board) {
      return res.status(400).json({ message: "title, list and board are required" });
    }
    const last = await Card.findOne({ list }).sort("-position");
    const position = last ? last.position + 1000 : 1000;
    const card = await Card.create({ title, list, board, position });
    res.status(201).json(card);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateCard = async (req, res) => {
  try {
    const allowed = ["title", "description", "dueDate", "labels", "assignees"];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });
    const card = await Card.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!card) return res.status(404).json({ message: "Card not found" });
    res.json(card);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteCard = async (req, res) => {
  try {
    const card = await Card.findByIdAndDelete(req.params.id);
    if (!card) return res.status(404).json({ message: "Card not found" });
    res.json({ message: "Card deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const moveCard = async (req, res) => {
  try {
    const { list, position } = req.body;
    const card = await Card.findByIdAndUpdate(
      req.params.id,
      { list, position },
      { new: true }
    );
    if (!card) return res.status(404).json({ message: "Card not found" });
    res.json(card);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};