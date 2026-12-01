import { Router } from 'express';
import {
  listEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  importEmployeesCsv,
} from '../controllers/employeeController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', listEmployees);
router.post('/', createEmployee);
router.post('/import', importEmployeesCsv);
router.put('/:id', updateEmployee);
router.delete('/:id', deleteEmployee);

export default router;
