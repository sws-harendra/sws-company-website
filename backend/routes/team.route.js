const express = require("express");
const router = express.Router();
const controller = require("../controllers/team.controller");

// CRUD endpoints
router.post("/", controller.create);
router.get("/", controller.findAll);
router.put("/reorder", controller.reorder);
router.get("/:id", controller.findOne);
router.put("/:id", controller.update);
router.delete("/:id", controller.delete);

module.exports = router;
