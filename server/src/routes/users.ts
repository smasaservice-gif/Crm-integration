import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '@/utils/database';
import { authenticate, authorize, AuthRequest } from '@/middleware/auth';
import { asyncHandler, CustomError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

const router = Router();

// Validation schemas
const updateUserSchema = z.object({
  firstName: z.string().min(1, 'First name is required').optional(),
  lastName: z.string().min(1, 'Last name is required').optional(),
  role: z.enum(['admin', 'manager', 'analyst', 'viewer']).optional(),
  isActive: z.boolean().optional()
});

const querySchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  search: z.string().optional(),
  role: z.enum(['admin', 'manager', 'analyst', 'viewer']).optional(),
  isActive: z.string().transform(val => val === 'true').optional()
});

/**
 * @swagger
 * /api/v1/users:
 *   get:
 *     summary: Get all users
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *         description: Number of users per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for name or email
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [admin, manager, analyst, viewer]
 *         description: Filter by role
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.get('/', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const validatedQuery = querySchema.parse(req.query);
  const page = validatedQuery.page || 1;
  const limit = validatedQuery.limit || 10;
  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = {};
  
  if (validatedQuery.search) {
    where.OR = [
      { firstName: { contains: validatedQuery.search, mode: 'insensitive' } },
      { lastName: { contains: validatedQuery.search, mode: 'insensitive' } },
      { email: { contains: validatedQuery.search, mode: 'insensitive' } }
    ];
  }

  if (validatedQuery.role) {
    where.role = validatedQuery.role;
  }

  if (validatedQuery.isActive !== undefined) {
    where.isActive = validatedQuery.isActive;
  }

  // Get users with pagination
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    }),
    prisma.user.count({ where })
  ]);

  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  });
}));

/**
 * @swagger
 * /api/v1/users/{id}:
 *   get:
 *     summary: Get user by ID
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User retrieved successfully
 *       404:
 *         description: User not found
 */
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true
    }
  });

  if (!user) {
    throw new CustomError('User not found', 404);
  }

  // Users can only view their own profile unless they're admin/manager
  if (req.user!.id !== id && !['admin', 'manager'].includes(req.user!.role)) {
    throw new CustomError('Access denied', 403);
  }

  res.json({
    success: true,
    data: { user }
  });
}));

/**
 * @swagger
 * /api/v1/users/{id}:
 *   put:
 *     summary: Update user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [admin, manager, analyst, viewer]
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: User updated successfully
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.put('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const validatedData = updateUserSchema.parse(req.body);

  // Check if user exists
  const existingUser = await prisma.user.findUnique({
    where: { id }
  });

  if (!existingUser) {
    throw new CustomError('User not found', 404);
  }

  // Users can only update their own profile unless they're admin/manager
  if (req.user!.id !== id && !['admin', 'manager'].includes(req.user!.role)) {
    throw new CustomError('Access denied', 403);
  }

  // Only admins can change roles and active status
  if ((validatedData.role || validatedData.isActive !== undefined) && req.user!.role !== 'admin') {
    throw new CustomError('Only admins can change user roles and status', 403);
  }

  // Prevent users from deactivating themselves
  if (validatedData.isActive === false && req.user!.id === id) {
    throw new CustomError('You cannot deactivate your own account', 400);
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: validatedData,
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      updatedAt: true
    }
  });

  logger.info(`User updated: ${updatedUser.email} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'User updated successfully',
    data: { user: updatedUser }
  });
}));

/**
 * @swagger
 * /api/v1/users/{id}:
 *   delete:
 *     summary: Delete user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.delete('/:id', authenticate, authorize('admin'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Check if user exists
  const existingUser = await prisma.user.findUnique({
    where: { id }
  });

  if (!existingUser) {
    throw new CustomError('User not found', 404);
  }

  // Prevent users from deleting themselves
  if (req.user!.id === id) {
    throw new CustomError('You cannot delete your own account', 400);
  }

  // Soft delete by deactivating
  await prisma.user.update({
    where: { id },
    data: { isActive: false }
  });

  logger.info(`User deactivated: ${existingUser.email} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'User deactivated successfully'
  });
}));

export default router;

