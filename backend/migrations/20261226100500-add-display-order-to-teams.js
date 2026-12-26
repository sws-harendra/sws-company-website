"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable("teams").catch(() => null);
    if (!tableInfo) return;

    if (!tableInfo.display_order) {
      await queryInterface.addColumn("teams", "display_order", {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });

      await queryInterface.addIndex("teams", ["display_order"], {
        name: "idx_teams_display_order",
      });

      // Backfill existing team members with sequential display_order based on current id order
      const [rows] = await queryInterface.sequelize.query(
        "SELECT id FROM teams ORDER BY id ASC"
      );
      for (let i = 0; i < rows.length; i++) {
        await queryInterface.sequelize.query(
          "UPDATE teams SET display_order = :order WHERE id = :id",
          {
            replacements: { order: i + 1, id: rows[i].id },
          }
        );
      }
    }
  },

  async down(queryInterface) {
    const tableInfo = await queryInterface.describeTable("teams").catch(() => null);
    if (!tableInfo || !tableInfo.display_order) return;

    await queryInterface
      .removeIndex("teams", "idx_teams_display_order")
      .catch(() => {});
    await queryInterface.removeColumn("teams", "display_order");
  },
};
