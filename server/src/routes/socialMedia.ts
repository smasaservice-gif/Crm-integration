import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '@/utils/database';
import { authenticate, authorize, AuthRequest } from '@/middleware/auth';
import { asyncHandler, CustomError } from '@/middleware/errorHandler';
import { logger } from '@/utils/logger';

const router = Router();

// Validation schemas
const socialMediaPostSchema = z.object({
  platform: z.enum(['facebook', 'twitter', 'instagram', 'linkedin']),
  content: z.object({
    text: z.string().min(1, 'Post text is required'),
    mediaUrls: z.array(z.string().url()).optional(),
    hashtags: z.array(z.string()).optional(),
    mentions: z.array(z.string()).optional()
  }),
  scheduling: z.object({
    scheduledAt: z.string().datetime().optional(),
    timezone: z.string().optional()
  }).optional(),
  targeting: z.object({
    audience: z.string().optional(),
    location: z.string().optional(),
    demographics: z.record(z.any()).optional()
  }).optional(),
  campaignId: z.string().optional()
});

const querySchema = z.object({
  page: z.string().transform(Number).optional(),
  limit: z.string().transform(Number).optional(),
  search: z.string().optional(),
  platform: z.enum(['facebook', 'twitter', 'instagram', 'linkedin']).optional(),
  status: z.enum(['draft', 'scheduled', 'published', 'failed']).optional()
});

/**
 * @swagger
 * /api/v1/social-media/posts:
 *   get:
 *     summary: Get all social media posts
 *     tags: [Social Media]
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
 *         description: Number of posts per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term
 *       - in: query
 *         name: platform
 *         schema:
 *           type: string
 *           enum: [facebook, twitter, instagram, linkedin]
 *         description: Filter by platform
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, scheduled, published, failed]
 *         description: Filter by status
 *     responses:
 *       200:
 *         description: Social media posts retrieved successfully
 */
router.get('/posts', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const validatedQuery = querySchema.parse(req.query);
  const page = validatedQuery.page || 1;
  const limit = validatedQuery.limit || 10;
  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = {};
  
  if (validatedQuery.search) {
    where.OR = [
      { 'content.text': { contains: validatedQuery.search, mode: 'insensitive' } }
    ];
  }

  if (validatedQuery.platform) {
    where.platform = validatedQuery.platform;
  }

  if (validatedQuery.status) {
    where.status = validatedQuery.status;
  }

  // Get social media posts with pagination
  const [posts, total] = await Promise.all([
    prisma.socialMediaPost.findMany({
      where,
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        campaign: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    }),
    prisma.socialMediaPost.count({ where })
  ]);

  const totalPages = Math.ceil(total / limit);

  res.json({
    success: true,
    data: {
      posts,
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
 * /api/v1/social-media/posts:
 *   post:
 *     summary: Create new social media post
 *     tags: [Social Media]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - platform
 *               - content
 *             properties:
 *               platform:
 *                 type: string
 *                 enum: [facebook, twitter, instagram, linkedin]
 *               content:
 *                 type: object
 *                 properties:
 *                   text:
 *                     type: string
 *                   mediaUrls:
 *                     type: array
 *                     items:
 *                       type: string
 *                   hashtags:
 *                     type: array
 *                     items:
 *                       type: string
 *                   mentions:
 *                     type: array
 *                     items:
 *                       type: string
 *               scheduling:
 *                 type: object
 *               targeting:
 *                 type: object
 *               campaignId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Social media post created successfully
 */
router.post('/posts', authenticate, authorize('admin', 'manager', 'analyst'), asyncHandler(async (req: AuthRequest, res) => {
  const validatedData = socialMediaPostSchema.parse(req.body);

  // Check if campaign exists (if provided)
  if (validatedData.campaignId) {
    const campaign = await prisma.campaign.findUnique({
      where: { id: validatedData.campaignId }
    });

    if (!campaign) {
      throw new CustomError('Campaign not found', 404);
    }
  }

  const post = await prisma.socialMediaPost.create({
    data: {
      ...validatedData,
      createdBy: req.user!.id,
      status: 'draft'
    },
    include: {
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      },
      campaign: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  logger.info(`Social media post created: ${post.id} by ${req.user!.email}`);

  res.status(201).json({
    success: true,
    message: 'Social media post created successfully',
    data: { post }
  });
}));

/**
 * @swagger
 * /api/v1/social-media/posts/{id}:
 *   get:
 *     summary: Get social media post by ID
 *     tags: [Social Media]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     responses:
 *       200:
 *         description: Social media post retrieved successfully
 *       404:
 *         description: Post not found
 */
router.get('/posts/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const post = await prisma.socialMediaPost.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      },
      campaign: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  if (!post) {
    throw new CustomError('Social media post not found', 404);
  }

  res.json({
    success: true,
    data: { post }
  });
}));

/**
 * @swagger
 * /api/v1/social-media/posts/{id}:
 *   put:
 *     summary: Update social media post
 *     tags: [Social Media]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               platform:
 *                 type: string
 *                 enum: [facebook, twitter, instagram, linkedin]
 *               content:
 *                 type: object
 *               scheduling:
 *                 type: object
 *               targeting:
 *                 type: object
 *               status:
 *                 type: string
 *                 enum: [draft, scheduled, published, failed]
 *     responses:
 *       200:
 *         description: Social media post updated successfully
 *       404:
 *         description: Post not found
 */
router.put('/posts/:id', authenticate, authorize('admin', 'manager', 'analyst'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = socialMediaPostSchema.partial().parse(req.body);

  const existingPost = await prisma.socialMediaPost.findUnique({
    where: { id }
  });

  if (!existingPost) {
    throw new CustomError('Social media post not found', 404);
  }

  const updatedPost = await prisma.socialMediaPost.update({
    where: { id },
    data: updateData,
    include: {
      createdBy: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true
        }
      },
      campaign: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  logger.info(`Social media post updated: ${updatedPost.id} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Social media post updated successfully',
    data: { post: updatedPost }
  });
}));

/**
 * @swagger
 * /api/v1/social-media/posts/{id}:
 *   delete:
 *     summary: Delete social media post
 *     tags: [Social Media]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     responses:
 *       200:
 *         description: Social media post deleted successfully
 *       404:
 *         description: Post not found
 */
router.delete('/posts/:id', authenticate, authorize('admin', 'manager'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const existingPost = await prisma.socialMediaPost.findUnique({
    where: { id }
  });

  if (!existingPost) {
    throw new CustomError('Social media post not found', 404);
  }

  await prisma.socialMediaPost.delete({
    where: { id }
  });

  logger.info(`Social media post deleted: ${existingPost.id} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Social media post deleted successfully'
  });
}));

/**
 * @swagger
 * /api/v1/social-media/posts/{id}/publish:
 *   post:
 *     summary: Publish social media post
 *     tags: [Social Media]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Post ID
 *     responses:
 *       200:
 *         description: Social media post published successfully
 *       404:
 *         description: Post not found
 */
router.post('/posts/:id/publish', authenticate, authorize('admin', 'manager', 'analyst'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const post = await prisma.socialMediaPost.findUnique({
    where: { id }
  });

  if (!post) {
    throw new CustomError('Social media post not found', 404);
  }

  if (post.status === 'published') {
    throw new CustomError('Post is already published', 400);
  }

  // TODO: Implement actual social media publishing logic
  // For now, just update the status
  const updatedPost = await prisma.socialMediaPost.update({
    where: { id },
    data: { 
      status: 'published',
      publishedAt: new Date()
    }
  });

  logger.info(`Social media post published: ${updatedPost.id} by ${req.user!.email}`);

  res.json({
    success: true,
    message: 'Social media post published successfully',
    data: { post: updatedPost }
  });
}));

/**
 * @swagger
 * /api/v1/social-media/analytics:
 *   get:
 *     summary: Get social media analytics
 *     tags: [Social Media]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for analytics
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for analytics
 *       - in: query
 *         name: platform
 *         schema:
 *           type: string
 *           enum: [facebook, twitter, instagram, linkedin]
 *         description: Filter by platform
 *     responses:
 *       200:
 *         description: Social media analytics retrieved successfully
 */
router.get('/analytics', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const validatedQuery = z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    platform: z.enum(['facebook', 'twitter', 'instagram', 'linkedin']).optional()
  }).parse(req.query);

  // Build date filter
  const dateFilter: any = {};
  if (validatedQuery.startDate) {
    dateFilter.gte = new Date(validatedQuery.startDate);
  }
  if (validatedQuery.endDate) {
    dateFilter.lte = new Date(validatedQuery.endDate);
  }

  // Get analytics data
  const [
    totalPosts,
    publishedPosts,
    scheduledPosts,
    platformStats
  ] = await Promise.all([
    prisma.socialMediaPost.count({
      where: {
        ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
      }
    }),
    prisma.socialMediaPost.count({
      where: {
        status: 'published',
        ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
      }
    }),
    prisma.socialMediaPost.count({
      where: {
        status: 'scheduled',
        ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
      }
    }),
    prisma.socialMediaPost.groupBy({
      by: ['platform'],
      _count: {
        id: true
      },
      where: {
        ...(validatedQuery.platform && { platform: validatedQuery.platform }),
        ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
      }
    })
  ]);

  // Mock engagement data (in real implementation, this would come from social media APIs)
  const engagementData = {
    totalReach: 12500,
    totalEngagements: 850,
    engagementRate: 6.8,
    topPerformingPosts: [
      {
        id: '1',
        content: 'Water service update for Ward 1 residents',
        platform: 'facebook',
        reach: 1200,
        engagements: 95,
        engagementRate: 7.9
      },
      {
        id: '2',
        content: 'New park opening ceremony this weekend',
        platform: 'twitter',
        reach: 800,
        engagements: 65,
        engagementRate: 8.1
      }
    ]
  };

  res.json({
    success: true,
    data: {
      overview: {
        totalPosts,
        publishedPosts,
        scheduledPosts,
        draftPosts: totalPosts - publishedPosts - scheduledPosts
      },
      platformStats: platformStats.map(stat => ({
        platform: stat.platform,
        count: stat._count.id
      })),
      engagement: engagementData
    }
  });
}));

export default router;

