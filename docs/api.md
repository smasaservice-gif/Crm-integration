# API Documentation

This document provides comprehensive API documentation for the CRM Data Integration Platform.

## Base URL

- **Development**: `http://localhost:5000/api/v1`
- **Production**: `https://api.yourdomain.com/api/v1`

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Response Format

All API responses follow a consistent format:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {
    // Response data
  }
}
```

Error responses:

```json
{
  "success": false,
  "error": {
    "message": "Error description",
    "stack": "Error stack trace (development only)"
  }
}
```

## Pagination

List endpoints support pagination:

```json
{
  "success": true,
  "data": {
    "items": [...],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 100,
      "totalPages": 10,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

## Error Codes

| Code | Description |
|------|-------------|
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Validation Error |
| 500 | Internal Server Error |

## Endpoints

### Authentication

#### POST /auth/register

Register a new user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "role": "VIEWER"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "VIEWER",
      "createdAt": "2024-01-01T00:00:00Z"
    },
    "token": "jwt-token"
  }
}
```

#### POST /auth/login

Authenticate user and get JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "VIEWER"
    },
    "token": "jwt-token"
  }
}
```

#### GET /auth/me

Get current user profile.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "VIEWER",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00Z",
      "lastLoginAt": "2024-01-01T00:00:00Z"
    }
  }
}
```

#### PUT /auth/change-password

Change user password.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

#### POST /auth/logout

Logout user.

**Headers:**
```
Authorization: Bearer <token>
```

### Users

#### GET /users

Get all users (Admin/Manager only).

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `search` (string): Search term
- `role` (string): Filter by role
- `isActive` (boolean): Filter by active status

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "user-id",
        "email": "user@example.com",
        "firstName": "John",
        "lastName": "Doe",
        "role": "VIEWER",
        "isActive": true,
        "createdAt": "2024-01-01T00:00:00Z",
        "lastLoginAt": "2024-01-01T00:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

#### GET /users/:id

Get user by ID.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "VIEWER",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00Z",
      "lastLoginAt": "2024-01-01T00:00:00Z"
    }
  }
}
```

#### PUT /users/:id

Update user (Admin/Manager only).

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "role": "ANALYST",
  "isActive": true
}
```

#### DELETE /users/:id

Delete user (Admin only).

**Headers:**
```
Authorization: Bearer <token>
```

### Data Sources

#### GET /data/sources

Get all data sources.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `search` (string): Search term
- `type` (string): Filter by type (CSV, EXCEL, API, DATABASE)
- `status` (string): Filter by status (ACTIVE, INACTIVE, ERROR)

**Response:**
```json
{
  "success": true,
  "data": {
    "sources": [
      {
        "id": "source-id",
        "name": "Customer Data Q1 2024",
        "description": "Customer data from Q1 2024",
        "type": "CSV",
        "fileName": "customers_q1_2024.csv",
        "fileSize": 2048576,
        "recordCount": 1500,
        "processedRecordCount": 1485,
        "status": "ACTIVE",
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z",
        "uploader": {
          "id": "user-id",
          "firstName": "John",
          "lastName": "Doe",
          "email": "user@example.com"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

#### POST /data/upload

Upload and process data file.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Request Body:**
- `file` (file): Data file (CSV, Excel, TSV)
- `name` (string): Data source name
- `description` (string): Description

**Response:**
```json
{
  "success": true,
  "message": "File uploaded and processed successfully",
  "data": {
    "dataSourceId": "source-id",
    "recordCount": 1500,
    "processedRecords": 1485,
    "errors": [],
    "summary": {
      "totalRows": 1500,
      "validRows": 1485,
      "invalidRows": 15,
      "fields": [
        {
          "name": "email",
          "type": "email",
          "nullCount": 0,
          "uniqueCount": 1485,
          "sampleValues": ["user1@example.com", "user2@example.com"]
        }
      ]
    }
  }
}
```

#### GET /data/sources/:id

Get data source by ID.

**Headers:**
```
Authorization: Bearer <token>
```

#### PUT /data/sources/:id

Update data source.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "Updated Data Source Name",
  "description": "Updated description",
  "status": "ACTIVE"
}
```

#### DELETE /data/sources/:id

Delete data source.

**Headers:**
```
Authorization: Bearer <token>
```

### Campaigns

#### GET /campaigns

Get all campaigns.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `search` (string): Search term
- `type` (string): Filter by type (PREVENTIVE, EDUCATIONAL, SERVICE_UPDATE, MAINTENANCE_NOTICE)
- `status` (string): Filter by status (DRAFT, ACTIVE, PAUSED, COMPLETED, CANCELLED)

**Response:**
```json
{
  "success": true,
  "data": {
    "campaigns": [
      {
        "id": "campaign-id",
        "name": "Water Conservation Awareness",
        "description": "Educational campaign for water conservation",
        "type": "EDUCATIONAL",
        "targetAudience": {
          "wards": ["Ward 1", "Ward 2"],
          "demographics": {
            "ageGroups": ["25-45", "45-65"]
          }
        },
        "channels": ["email", "social_media", "web"],
        "content": {
          "subject": "Water Conservation Tips",
          "message": "Learn simple ways to conserve water",
          "tone": "educational",
          "language": "en"
        },
        "timing": {
          "startDate": "2024-04-01T00:00:00Z",
          "endDate": "2024-04-30T00:00:00Z",
          "frequency": "weekly"
        },
        "budget": {
          "estimatedCost": 5000,
          "currency": "USD"
        },
        "objectives": [
          "Increase water conservation awareness by 30%",
          "Reduce water usage by 15%"
        ],
        "successMetrics": [
          "Email open rate > 25%",
          "Social media engagement rate > 5%"
        ],
        "status": "ACTIVE",
        "activatedAt": "2024-04-01T00:00:00Z",
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z",
        "creator": {
          "id": "user-id",
          "firstName": "John",
          "lastName": "Doe",
          "email": "user@example.com"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

#### POST /campaigns

Create new campaign.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "New Campaign",
  "description": "Campaign description",
  "type": "EDUCATIONAL",
  "targetAudience": {
    "wards": ["Ward 1"],
    "demographics": {
      "ageGroups": ["25-45"]
    }
  },
  "channels": ["email", "social_media"],
  "content": {
    "subject": "Campaign Subject",
    "message": "Campaign message",
    "tone": "educational",
    "language": "en"
  },
  "timing": {
    "startDate": "2024-04-01T00:00:00Z",
    "endDate": "2024-04-30T00:00:00Z",
    "frequency": "weekly"
  },
  "budget": {
    "estimatedCost": 3000,
    "currency": "USD"
  },
  "objectives": [
    "Increase awareness by 20%"
  ],
  "successMetrics": [
    "Email open rate > 20%"
  ]
}
```

#### GET /campaigns/:id

Get campaign by ID.

**Headers:**
```
Authorization: Bearer <token>
```

#### PUT /campaigns/:id

Update campaign.

**Headers:**
```
Authorization: Bearer <token>
```

#### DELETE /campaigns/:id

Delete campaign.

**Headers:**
```
Authorization: Bearer <token>
```

#### POST /campaigns/:id/activate

Activate campaign.

**Headers:**
```
Authorization: Bearer <token>
```

#### POST /campaigns/:id/pause

Pause campaign.

**Headers:**
```
Authorization: Bearer <token>
```

### Social Media

#### GET /social-media/posts

Get all social media posts.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `search` (string): Search term
- `platform` (string): Filter by platform (FACEBOOK, TWITTER, INSTAGRAM, LINKEDIN)
- `status` (string): Filter by status (DRAFT, SCHEDULED, PUBLISHED, FAILED)

**Response:**
```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": "post-id",
        "platform": "FACEBOOK",
        "content": {
          "text": "Water conservation tip: Fix leaky faucets!",
          "hashtags": ["WaterConservation", "MunicipalTips"],
          "mentions": ["@MunicipalWaterDept"]
        },
        "scheduling": {
          "scheduledAt": "2024-04-15T10:00:00Z",
          "timezone": "UTC"
        },
        "targeting": {
          "audience": "residents",
          "location": "Ward 1, Ward 2",
          "demographics": {
            "ageGroups": ["25-65"]
          }
        },
        "status": "SCHEDULED",
        "publishedAt": null,
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z",
        "creator": {
          "id": "user-id",
          "firstName": "John",
          "lastName": "Doe",
          "email": "user@example.com"
        },
        "campaign": {
          "id": "campaign-id",
          "name": "Water Conservation Awareness"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

#### POST /social-media/posts

Create new social media post.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "platform": "FACEBOOK",
  "content": {
    "text": "Post content",
    "hashtags": ["hashtag1", "hashtag2"],
    "mentions": ["@mention"]
  },
  "scheduling": {
    "scheduledAt": "2024-04-15T10:00:00Z",
    "timezone": "UTC"
  },
  "targeting": {
    "audience": "residents",
    "location": "Ward 1",
    "demographics": {
      "ageGroups": ["25-65"]
    }
  },
  "campaignId": "campaign-id"
}
```

#### GET /social-media/posts/:id

Get social media post by ID.

**Headers:**
```
Authorization: Bearer <token>
```

#### PUT /social-media/posts/:id

Update social media post.

**Headers:**
```
Authorization: Bearer <token>
```

#### DELETE /social-media/posts/:id

Delete social media post.

**Headers:**
```
Authorization: Bearer <token>
```

#### POST /social-media/posts/:id/publish

Publish social media post.

**Headers:**
```
Authorization: Bearer <token>
```

#### GET /social-media/analytics

Get social media analytics.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate` (string): Start date (ISO 8601)
- `endDate` (string): End date (ISO 8601)
- `platform` (string): Filter by platform

**Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalPosts": 50,
      "publishedPosts": 45,
      "scheduledPosts": 5,
      "draftPosts": 0
    },
    "platformStats": [
      {
        "platform": "FACEBOOK",
        "count": 20
      },
      {
        "platform": "TWITTER",
        "count": 15
      }
    ],
    "engagement": {
      "totalReach": 12500,
      "totalEngagements": 850,
      "engagementRate": 6.8,
      "topPerformingPosts": [
        {
          "id": "post-id",
          "content": "Water service update for Ward 1 residents",
          "platform": "FACEBOOK",
          "reach": 1200,
          "engagements": 95,
          "engagementRate": 7.9
        }
      ]
    }
  }
}
```

### Analytics

#### GET /analytics/overview

Get analytics overview.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate` (string): Start date (ISO 8601)
- `endDate` (string): End date (ISO 8601)

**Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "totalDataSources": 10,
      "totalCampaigns": 25,
      "activeCampaigns": 8,
      "totalUsers": 15
    },
    "campaignMetrics": [
      {
        "type": "EDUCATIONAL",
        "count": 10
      },
      {
        "type": "PREVENTIVE",
        "count": 8
      }
    ],
    "dataSourceMetrics": [
      {
        "type": "CSV",
        "count": 6
      },
      {
        "type": "EXCEL",
        "count": 4
      }
    ]
  }
}
```

#### GET /analytics/performance

Get performance analytics.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate` (string): Start date (ISO 8601)
- `endDate` (string): End date (ISO 8601)
- `ward` (string): Filter by ward
- `suburb` (string): Filter by suburb

**Response:**
```json
{
  "success": true,
  "data": {
    "performanceMetrics": {
      "totalCampaigns": 25,
      "activeCampaigns": 8,
      "completedCampaigns": 15,
      "averageActivationTime": 2.5,
      "successRate": 85.5
    },
    "campaignPerformance": [
      {
        "id": "campaign-id",
        "name": "Water Conservation Awareness",
        "type": "EDUCATIONAL",
        "status": "ACTIVE",
        "createdAt": "2024-01-01T00:00:00Z",
        "activatedAt": "2024-01-02T00:00:00Z",
        "completedAt": null
      }
    ],
    "wardPerformance": [
      {
        "ward": "Ward 1",
        "totalRequests": 150,
        "resolvedRequests": 120,
        "averageResolutionTime": 24,
        "satisfactionScore": 4.2
      }
    ]
  }
}
```

#### GET /analytics/hotspots

Get hotspot analysis.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate` (string): Start date (ISO 8601)
- `endDate` (string): End date (ISO 8601)
- `serviceType` (string): Filter by service type
- `category` (string): Filter by category

**Response:**
```json
{
  "success": true,
  "data": {
    "geographicHotspots": [
      {
        "ward": "Ward 1",
        "suburb": "Suburb A",
        "issueTypes": ["Water", "Electricity", "Roads"],
        "frequency": 45,
        "severity": "high",
        "trend": "increasing",
        "affectedResidents": 1200,
        "averageResolutionTime": 48,
        "recurrenceRate": 0.3,
        "lastIncident": "2024-01-01T00:00:00Z"
      }
    ],
    "serviceHotspots": [
      {
        "serviceType": "Water",
        "category": "Infrastructure",
        "frequency": 25,
        "averageResolutionTime": 36,
        "recurrenceRate": 0.4,
        "affectedWards": ["Ward 1", "Ward 3"],
        "peakTimes": ["08:00-10:00", "18:00-20:00"],
        "seasonalPatterns": ["Summer", "Winter"],
        "rootCauses": ["Aging infrastructure", "High demand"]
      }
    ],
    "temporalHotspots": [
      {
        "timeOfDay": 8,
        "dayOfWeek": 1,
        "frequency": 15,
        "serviceTypes": ["Water", "Electricity"],
        "averageResolutionTime": 24,
        "severity": "medium"
      }
    ]
  }
}
```

#### GET /analytics/trends

Get trend analysis.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate` (string): Start date (ISO 8601)
- `endDate` (string): End date (ISO 8601)

**Response:**
```json
{
  "success": true,
  "data": {
    "serviceTrends": [
      {
        "serviceType": "Water",
        "trend": "increasing",
        "changePercentage": 15.5,
        "forecast": [
          {
            "month": "2024-01",
            "value": 120
          },
          {
            "month": "2024-02",
            "value": 135
          }
        ]
      }
    ],
    "wardTrends": [
      {
        "ward": "Ward 1",
        "trend": "increasing",
        "changePercentage": 20.3,
        "forecast": [
          {
            "month": "2024-01",
            "value": 100
          },
          {
            "month": "2024-02",
            "value": 115
          }
        ]
      }
    ]
  }
}
```

#### GET /analytics/reports

Generate analytics report.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate` (string): Start date (ISO 8601)
- `endDate` (string): End date (ISO 8601)
- `format` (string): Report format (json, pdf, excel)

**Response:**
```json
{
  "success": true,
  "data": {
    "report": {
      "generatedAt": "2024-01-01T00:00:00Z",
      "period": {
        "startDate": "2024-01-01T00:00:00Z",
        "endDate": "2024-01-31T00:00:00Z"
      },
      "summary": {
        "totalDataSources": 10,
        "totalCampaigns": 25,
        "activeCampaigns": 8
      },
      "insights": [
        "Water service requests have increased by 15.5% over the period",
        "Ward 1 shows the highest service request volume"
      ],
      "recommendations": [
        "Implement proactive maintenance for water infrastructure in Ward 1",
        "Increase staffing during peak hours"
      ]
    }
  }
}
```

### Integrations

#### GET /integrations

Get all integrations.

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (number): Page number
- `limit` (number): Items per page
- `search` (string): Search term
- `type` (string): Filter by type (SALESFORCE, ZENDESK, SERVICENOW, CUSTOM)
- `status` (string): Filter by status (ACTIVE, INACTIVE, ERROR)

**Response:**
```json
{
  "success": true,
  "data": {
    "integrations": [
      {
        "id": "integration-id",
        "name": "Salesforce CRM Integration",
        "type": "SALESFORCE",
        "description": "Integration with Salesforce CRM",
        "config": {
          "apiEndpoint": "https://municipality.salesforce.com",
          "apiVersion": "v58.0",
          "authentication": {
            "type": "oauth",
            "credentials": {
              "clientId": "sf_client_id"
            }
          }
        },
        "dataMapping": {
          "sourceFields": ["Id", "Name", "Email"],
          "targetFields": ["customerId", "firstName", "email"]
        },
        "syncSettings": {
          "frequency": "daily",
          "batchSize": 1000
        },
        "status": "ACTIVE",
        "lastTested": "2024-01-01T00:00:00Z",
        "lastSyncAt": "2024-01-01T00:00:00Z",
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-01T00:00:00Z",
        "creator": {
          "id": "user-id",
          "firstName": "John",
          "lastName": "Doe",
          "email": "user@example.com"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrev": false
    }
  }
}
```

#### POST /integrations

Create new integration.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "name": "New Integration",
  "type": "SALESFORCE",
  "description": "Integration description",
  "config": {
    "apiEndpoint": "https://api.example.com",
    "apiVersion": "v1",
    "authentication": {
      "type": "oauth",
      "credentials": {
        "clientId": "client_id",
        "clientSecret": "client_secret"
      }
    },
    "rateLimits": {
      "requestsPerMinute": 1000,
      "requestsPerHour": 10000
    }
  },
  "dataMapping": {
    "sourceFields": ["Id", "Name"],
    "targetFields": ["customerId", "firstName"]
  },
  "syncSettings": {
    "frequency": "daily",
    "batchSize": 1000
  }
}
```

#### GET /integrations/:id

Get integration by ID.

**Headers:**
```
Authorization: Bearer <token>
```

#### PUT /integrations/:id

Update integration.

**Headers:**
```
Authorization: Bearer <token>
```

#### DELETE /integrations/:id

Delete integration.

**Headers:**
```
Authorization: Bearer <token>
```

#### POST /integrations/:id/test

Test integration connection.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "testResult": {
      "success": true,
      "message": "Integration test completed successfully",
      "details": {
        "connectionStatus": "connected",
        "responseTime": "250ms",
        "lastTested": "2024-01-01T00:00:00Z",
        "errors": []
      }
    }
  }
}
```

#### POST /integrations/:id/sync

Trigger data synchronization.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "syncType": "incremental",
  "force": false
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "syncResult": {
      "success": true,
      "message": "Data synchronization completed successfully",
      "details": {
        "syncType": "incremental",
        "recordsProcessed": 150,
        "recordsCreated": 45,
        "recordsUpdated": 80,
        "recordsDeleted": 25,
        "errors": [],
        "duration": "2.5s",
        "startedAt": "2024-01-01T00:00:00Z",
        "completedAt": "2024-01-01T00:00:02Z"
      }
    }
  }
}
```

#### GET /integrations/:id/status

Get integration status and health.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "status": {
      "integrationId": "integration-id",
      "name": "Salesforce CRM Integration",
      "type": "SALESFORCE",
      "status": "ACTIVE",
      "health": {
        "connectionStatus": "healthy",
        "lastTested": "2024-01-01T00:00:00Z",
        "lastSync": "2024-01-01T00:00:00Z",
        "uptime": "99.9%",
        "responseTime": "180ms",
        "errorRate": "0.1%"
      },
      "metrics": {
        "totalSyncs": 45,
        "successfulSyncs": 44,
        "failedSyncs": 1,
        "averageSyncTime": "2.3s",
        "recordsProcessed": 12500,
        "lastError": null
      },
      "configuration": {
        "syncFrequency": "daily",
        "batchSize": 1000,
        "retryPolicy": {
          "maxRetries": 3,
          "retryDelay": 1000
        }
      }
    }
  }
}
```

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **General API**: 100 requests per 15 minutes per IP
- **Authentication**: 5 requests per minute per IP
- **File Upload**: 10 requests per hour per user

Rate limit headers are included in responses:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## WebSocket Events

The API supports real-time updates via WebSocket:

### Connection

```javascript
const socket = io('http://localhost:5000');

socket.on('connect', () => {
  console.log('Connected to server');
});

socket.on('disconnect', () => {
  console.log('Disconnected from server');
});
```

### Events

#### Join Room
```javascript
socket.emit('join-room', 'campaign-updates');
```

#### Leave Room
```javascript
socket.emit('leave-room', 'campaign-updates');
```

#### Real-time Updates
```javascript
socket.on('campaign-updated', (data) => {
  console.log('Campaign updated:', data);
});

socket.on('data-sync-completed', (data) => {
  console.log('Data sync completed:', data);
});
```

## SDKs and Libraries

### JavaScript/TypeScript

```bash
npm install axios socket.io-client
```

```typescript
import axios from 'axios';
import io from 'socket.io-client';

const api = axios.create({
  baseURL: 'http://localhost:5000/api/v1',
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const socket = io('http://localhost:5000');
```

### Python

```bash
pip install requests websocket-client
```

```python
import requests
import websocket

headers = {
    'Authorization': f'Bearer {token}',
    'Content-Type': 'application/json'
}

response = requests.get('http://localhost:5000/api/v1/campaigns', headers=headers)
```

## Error Handling

### Common Error Scenarios

1. **Authentication Errors**
   - Invalid token
   - Expired token
   - Insufficient permissions

2. **Validation Errors**
   - Missing required fields
   - Invalid data format
   - Business rule violations

3. **Resource Errors**
   - Resource not found
   - Resource already exists
   - Resource conflict

4. **System Errors**
   - Database connection issues
   - External service failures
   - Internal server errors

### Error Response Examples

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": {
      "email": "Invalid email format",
      "password": "Password must be at least 8 characters"
    }
  }
}
```

```json
{
  "success": false,
  "error": {
    "message": "Resource not found",
    "code": "RESOURCE_NOT_FOUND"
  }
}
```

## Testing

### Postman Collection

Import the Postman collection for easy API testing:

```json
{
  "info": {
    "name": "CRM Platform API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Authentication",
      "item": [
        {
          "name": "Register",
          "request": {
            "method": "POST",
            "header": [],
            "body": {
              "mode": "raw",
              "raw": "{\n  \"email\": \"user@example.com\",\n  \"password\": \"password123\",\n  \"firstName\": \"John\",\n  \"lastName\": \"Doe\"\n}"
            },
            "url": {
              "raw": "{{baseUrl}}/auth/register",
              "host": ["{{baseUrl}}"],
              "path": ["auth", "register"]
            }
          }
        }
      ]
    }
  ]
}
```

### cURL Examples

```bash
# Register user
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'

# Get campaigns
curl -X GET http://localhost:5000/api/v1/campaigns \
  -H "Authorization: Bearer <token>"
```

## Support

For API support:
- Check the documentation
- Review error messages
- Test with Postman collection
- Contact the development team
- Create an issue in the repository

