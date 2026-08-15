import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import {
  createApplication,
  listApplications,
  getApplication,
  updateApplication,
  deleteApplication,
  getStats,
} from "../controllers/applicationController";

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/applications:
 *   post:
 *     summary: Create a job application
 *     tags: [Applications]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [company, role, appliedDate]
 *             properties:
 *               company: { type: string, example: Outbox }
 *               role: { type: string, example: SDE Intern }
 *               status: { type: string, enum: [APPLIED, INTERVIEW, OFFER, REJECTED] }
 *               appliedDate: { type: string, format: date }
 *               notes: { type: string }
 *     responses:
 *       201: { description: Application created }
 *       400: { description: Invalid input }
 *   get:
 *     summary: List job applications for the logged-in user
 *     tags: [Applications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [APPLIED, INTERVIEW, OFFER, REJECTED] }
 *         description: Optional filter by status
 *     responses:
 *       200: { description: List of applications }
 */
router.post("/", createApplication);
router.get("/", listApplications);

/**
 * @openapi
 * /api/applications/stats:
 *   get:
 *     summary: Get application counts grouped by status
 *     tags: [Applications]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Stats object with total and per-status counts }
 */
router.get("/stats", getStats);

/**
 * @openapi
 * /api/applications/{id}:
 *   get:
 *     summary: Get a single job application by id
 *     tags: [Applications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: The application }
 *       404: { description: Not found }
 *   put:
 *     summary: Update a job application
 *     tags: [Applications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               company: { type: string }
 *               role: { type: string }
 *               status: { type: string, enum: [APPLIED, INTERVIEW, OFFER, REJECTED] }
 *               appliedDate: { type: string, format: date }
 *               notes: { type: string }
 *     responses:
 *       200: { description: Updated application }
 *       404: { description: Not found }
 *   delete:
 *     summary: Delete a job application
 *     tags: [Applications]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       204: { description: Deleted }
 *       404: { description: Not found }
 */
router.get("/:id", getApplication);
router.put("/:id", updateApplication);
router.delete("/:id", deleteApplication);

export default router;
