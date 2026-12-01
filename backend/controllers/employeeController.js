import { z } from 'zod';
import { Employee } from '../models/Employee.js';
import { ActivityLog } from '../models/ActivityLog.js';

const employeeSchema = z.object({
  name: z.string().min(1),
  employeeId: z.string().min(1),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional().default(''),
  department: z.string().optional().default('General'),
  isActive: z.boolean().optional().default(true),
});

export async function listEmployees(req, res, next) {
  try {
    const { search, department, active } = req.query;
    const filter = {};
    if (department && department !== 'all') filter.department = department;
    if (active === 'true') filter.isActive = true;
    if (active === 'false') filter.isActive = false;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
      ];
    }
    const employees = await Employee.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ employees });
  } catch (err) {
    next(err);
  }
}

export async function createEmployee(req, res, next) {
  try {
    const parsed = employeeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid employee data', errors: parsed.error.issues });
    }
    const employee = await Employee.create(parsed.data);
    await ActivityLog.create({
      adminId: req.admin._id,
      action: 'EMPLOYEE_CREATE',
      details: `Added employee ${employee.name} (${employee.employeeId})`,
    });
    res.status(201).json({ employee });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Employee ID already exists' });
    }
    next(err);
  }
}

export async function updateEmployee(req, res, next) {
  try {
    const parsed = employeeSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Invalid employee data' });
    }
    const employee = await Employee.findByIdAndUpdate(req.params.id, parsed.data, { new: true });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json({ employee });
  } catch (err) {
    next(err);
  }
}

export async function deleteEmployee(req, res, next) {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    await ActivityLog.create({
      adminId: req.admin._id,
      action: 'EMPLOYEE_DELETE',
      details: `Removed employee ${employee.name} (${employee.employeeId})`,
    });
    res.json({ message: 'Employee deleted' });
  } catch (err) {
    next(err);
  }
}

export async function importEmployeesCsv(req, res, next) {
  try {
    const { rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ message: 'No employee rows provided' });
    }
    let inserted = 0;
    for (const row of rows) {
      if (!row.name || !row.employeeId) continue;
      await Employee.updateOne(
        { employeeId: String(row.employeeId).trim() },
        {
          $set: {
            name: String(row.name).trim(),
            email: String(row.email || '').trim().toLowerCase(),
            phone: String(row.phone || '').trim(),
            department: String(row.department || 'General').trim(),
            isActive: row.isActive !== false,
          },
        },
        { upsert: true }
      );
      inserted += 1;
    }
    res.json({ imported: inserted });
  } catch (err) {
    next(err);
  }
}
