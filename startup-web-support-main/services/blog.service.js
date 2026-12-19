// services/blog.service.js
import { API_URL } from "@/constants";
import axios from "axios";

const blogService = {
  getAll: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = query ? `${API_URL}/blogs?${query}` : `${API_URL}/blogs`;
    const res = await axios.get(url);
    return res.data;
  },

  getLocations: async () => {
    const res = await axios.get(`${API_URL}/blogs/locations`);
    return res.data;
  },

  getBySlug: async (slug) => {
    const res = await axios.get(`${API_URL}/blogs/${slug}`);
    return res.data;
  },

  getById: async (id) => {
    try {
      const res = await axios.get(`${API_URL}/blogs/id/${id}`);
      return res.data;
    } catch {
      try {
        const res = await axios.get(`${API_URL}/blogs/${id}`);
        return res.data;
      } catch {
        const all = await blogService.getAll();
        const found = all.find(
          (b) => String(b.id) === String(id) || b.slug === String(id)
        );
        if (found) return found;
        throw new Error("Blog not found");
      }
    }
  },

  create: async (data) => {
    const res = await axios.post(`${API_URL}/blogs`, data);
    return res.data;
  },

  update: async (id, data) => {
    const res = await axios.put(`${API_URL}/blogs/${id}`, data);
    return res.data;
  },

  remove: async (id) => {
    const res = await axios.delete(`${API_URL}/blogs/${id}`);
    return res.data;
  },
  setFeatured: async (id, featuredBlogIds) => {
    const res = await axios.post(`${API_URL}/blogs/${id}/featured`, {
      featuredBlogIds,
    });
    return res.data;
  },

  generateWithAI: async (payload) => {
    const startRes = await axios.post(`${API_URL}/blogs/generate-ai`, {
      ...payload,
      async: true,
    });

    // Backwards-compatible fallback if backend returns synchronous payload directly
    if (startRes.data?.data) {
      return startRes.data;
    }

    const jobId = startRes.data?.jobId;
    if (!jobId) {
      throw new Error("Failed to start AI blog generation job.");
    }

    const pollIntervalMs = 2000;
    const maxWaitMs = 180000;
    const startedAt = Date.now();

    while (Date.now() - startedAt < maxWaitMs) {
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
      const statusRes = await axios.get(`${API_URL}/blogs/generate-ai/${jobId}`);
      const job = statusRes.data;

      if (job?.status === "completed") {
        return job;
      }
      if (job?.status === "failed") {
        throw new Error(job.message || "AI blog generation failed.");
      }
    }

    throw new Error("AI blog generation took too long. Please try again.");
  },

  syncSitemap: async () => {
    const res = await axios.post(`${API_URL}/blogs/sync-sitemap`);
    return res.data;
  },
};

export default blogService;
