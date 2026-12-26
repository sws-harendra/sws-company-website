const db = require("../models");
const Team = db.Team;

const DEFAULT_TEAM_ORDER = [
  ["display_order", "ASC"],
  ["id", "ASC"],
];

const parseOrderValue = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) return NaN;
  return parsed;
};

module.exports = {
  // Create a new team member
  async create(req, res) {
    try {
      const { image, name, position, description, display_order } = req.body;

      if (!name || !position)
        return res
          .status(400)
          .json({ success: false, message: "Name and position are required" });

      let orderValue = parseOrderValue(display_order);
      if (Number.isNaN(orderValue)) {
        return res.status(400).json({
          success: false,
          message: "display_order must be a non-negative integer",
        });
      }

      if (orderValue === null) {
        const maxOrder = await Team.max("display_order");
        orderValue = Number.isFinite(maxOrder) ? maxOrder + 1 : 1;
      }

      const newMember = await Team.create({
        image,
        name,
        position,
        description,
        display_order: orderValue,
      });
      res.json({ success: true, data: newMember });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get all team members
  async findAll(req, res) {
    try {
      const teams = await Team.findAll({ order: DEFAULT_TEAM_ORDER });
      res.json({ success: true, data: teams });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get single team member
  async findOne(req, res) {
    try {
      const { id } = req.params;
      const team = await Team.findByPk(id);
      if (!team)
        return res
          .status(404)
          .json({ success: false, message: "Team member not found" });
      res.json({ success: true, data: team });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Update a team member
  async update(req, res) {
    try {
      const { id } = req.params;
      const { image, name, position, description, display_order } = req.body;

      const team = await Team.findByPk(id);
      if (!team)
        return res
          .status(404)
          .json({ success: false, message: "Team member not found" });

      const payload = { image, name, position, description };
      if (display_order !== undefined) {
        const orderValue = parseOrderValue(display_order);
        if (Number.isNaN(orderValue)) {
          return res.status(400).json({
            success: false,
            message: "display_order must be a non-negative integer",
          });
        }
        if (orderValue !== null) {
          payload.display_order = orderValue;
        }
      }

      await team.update(payload);
      res.json({ success: true, data: team });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Reorder team members atomically
  async reorder(req, res) {
    const transaction = await db.sequelize.transaction();
    try {
      const { orderedIds } = req.body;

      if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "orderedIds must be a non-empty array of team member IDs",
        });
      }

      const normalizedIds = orderedIds.map((id) => Number(id));
      const hasInvalidId = normalizedIds.some(
        (id) => !Number.isInteger(id) || id <= 0
      );
      if (hasInvalidId || new Set(normalizedIds).size !== normalizedIds.length) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "orderedIds must contain unique positive integer IDs",
        });
      }

      const existingCount = await Team.count({
        where: { id: normalizedIds },
        transaction,
      });
      if (existingCount !== normalizedIds.length) {
        await transaction.rollback();
        return res.status(404).json({
          success: false,
          message: "One or more team member IDs were not found",
        });
      }

      for (let i = 0; i < normalizedIds.length; i++) {
        await Team.update(
          { display_order: i + 1 },
          { where: { id: normalizedIds[i] }, transaction }
        );
      }

      await transaction.commit();

      const teams = await Team.findAll({ order: DEFAULT_TEAM_ORDER });
      res.json({
        success: true,
        message: "Team order updated",
        data: teams,
      });
    } catch (err) {
      await transaction.rollback();
      console.error(err);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Delete a team member
  async delete(req, res) {
    try {
      const { id } = req.params;
      const team = await Team.findByPk(id);
      if (!team)
        return res
          .status(404)
          .json({ success: false, message: "Team member not found" });

      await team.destroy();
      res.json({ success: true, message: "Team member deleted" });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
