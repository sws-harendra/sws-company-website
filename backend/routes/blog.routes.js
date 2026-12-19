const express = require("express");
const router = express.Router();
const blogController = require("../controllers/blog.controller");

// AI Generation
router.post("/generate-ai", blogController.generateBlogWithAI);
router.get("/generate-ai/:jobId", blogController.getAiBlogGenerationStatus);

// Sitemap Synchronization
router.post("/sync-sitemap", blogController.syncSitemap);

// Locations
router.get("/locations", blogController.getBlogLocations);

// CRUD
router.post("/", blogController.createBlog);
router.get("/", blogController.getAllBlogs);
router.get("/id/:id", blogController.getBlogById);
router.get("/:slug", blogController.getBlogBySlug);
router.put("/:id", blogController.updateBlog);
router.delete("/:id", blogController.deleteBlog);
router.post("/:id/featured", blogController.featuredBlogs);

module.exports = router;
