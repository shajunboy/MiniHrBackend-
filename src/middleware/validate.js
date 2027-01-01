import { z } from 'zod';

const sriLankanPhoneRegex = /^0\d{9}$/;

export const employeeCreateSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').optional(),
    name: z.string().trim().min(2, 'Full name is required').optional(),
    employeeId: z.string().trim().min(1).optional(),
    email: z.string().trim().email('Please enter a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(
        sriLankanPhoneRegex,
        'Phone number must be a valid 10-digit Sri Lankan number (e.g. 0771234567)'
      ),
    department: z.string().trim().min(1, 'Department is required'),
    designation: z.string().trim().min(1, 'Designation is required'),
    password: z.string().min(6).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((d) => Boolean(d.fullName || d.name), {
    message: 'Full name is required',
    path: ['fullName'],
  });

export const employeeUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').optional(),
  name: z.string().trim().min(2, 'Full name is required').optional(),
  employeeId: z.string().trim().min(1).optional(),
  email: z.string().trim().email('Please enter a valid email address').optional(),
  phone: z
    .string()
    .trim()
    .regex(
      sriLankanPhoneRegex,
      'Phone number must be a valid 10-digit Sri Lankan number (e.g. 0771234567)'
    )
    .optional(),
  department: z.string().trim().min(1, 'Department is required').optional(),
  designation: z.string().trim().min(1, 'Designation is required').optional(),
  isActive: z.boolean().optional(),
});

export const loginBodySchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordBodySchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'New password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'New password must contain at least one lowercase letter')
    .regex(/\d/, 'New password must contain at least one number'),
});

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body || {});
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return res.status(400).json({
        message: firstIssue?.message || 'Validation failed',
        errors: result.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
    }
    req.validatedBody = result.data;
    return next();
  };
}
