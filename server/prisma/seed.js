"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Starting database seeding...');
    const adminPassword = await bcryptjs_1.default.hash('admin123', 12);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@crmplatform.com' },
        update: {},
        create: {
            email: 'admin@crmplatform.com',
            password: adminPassword,
            firstName: 'Admin',
            lastName: 'User',
            role: client_1.UserRole.ADMIN,
            isActive: true
        }
    });
    const managerPassword = await bcryptjs_1.default.hash('manager123', 12);
    const manager = await prisma.user.upsert({
        where: { email: 'manager@crmplatform.com' },
        update: {},
        create: {
            email: 'manager@crmplatform.com',
            password: managerPassword,
            firstName: 'Manager',
            lastName: 'User',
            role: client_1.UserRole.MANAGER,
            isActive: true
        }
    });
    const analystPassword = await bcryptjs_1.default.hash('analyst123', 12);
    const analyst = await prisma.user.upsert({
        where: { email: 'analyst@crmplatform.com' },
        update: {},
        create: {
            email: 'analyst@crmplatform.com',
            password: analystPassword,
            firstName: 'Analyst',
            lastName: 'User',
            role: client_1.UserRole.ANALYST,
            isActive: true
        }
    });
    const viewerPassword = await bcryptjs_1.default.hash('viewer123', 12);
    const viewer = await prisma.user.upsert({
        where: { email: 'viewer@crmplatform.com' },
        update: {},
        create: {
            email: 'viewer@crmplatform.com',
            password: viewerPassword,
            firstName: 'Viewer',
            lastName: 'User',
            role: client_1.UserRole.VIEWER,
            isActive: true
        }
    });
    console.log('✅ Users created successfully');
    const dataSource1 = await prisma.dataSource.create({
        data: {
            name: 'Municipal Service Requests - Q1 2024',
            description: 'Service requests data from Q1 2024 including water, electricity, and waste management',
            type: client_1.DataSourceType.CSV,
            fileName: 'service_requests_q1_2024.csv',
            fileSize: 2048576,
            recordCount: 1500,
            processedRecordCount: 1485,
            status: client_1.DataSourceStatus.ACTIVE,
            config: {
                originalName: 'service_requests_q1_2024.csv',
                mimeType: 'text/csv',
                uploadedAt: new Date().toISOString(),
                columns: ['requestId', 'customerId', 'serviceType', 'category', 'priority', 'description', 'ward', 'suburb', 'createdAt']
            },
            uploadedBy: admin.id
        }
    });
    const dataSource2 = await prisma.dataSource.create({
        data: {
            name: 'Customer Complaints - March 2024',
            description: 'Customer complaints data for March 2024',
            type: client_1.DataSourceType.EXCEL,
            fileName: 'complaints_march_2024.xlsx',
            fileSize: 1536000,
            recordCount: 800,
            processedRecordCount: 795,
            status: client_1.DataSourceStatus.ACTIVE,
            config: {
                originalName: 'complaints_march_2024.xlsx',
                mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                uploadedAt: new Date().toISOString(),
                sheets: ['Complaints', 'Categories', 'Wards']
            },
            uploadedBy: manager.id
        }
    });
    console.log('✅ Data sources created successfully');
    const campaign1 = await prisma.campaign.create({
        data: {
            name: 'Water Conservation Awareness',
            description: 'Educational campaign to promote water conservation practices among residents',
            type: client_1.CampaignType.EDUCATIONAL,
            targetAudience: {
                wards: ['Ward 1', 'Ward 2', 'Ward 3'],
                demographics: {
                    ageGroups: ['25-45', '45-65'],
                    incomeLevels: ['middle', 'high']
                }
            },
            channels: ['email', 'social_media', 'web'],
            content: {
                subject: 'Water Conservation Tips for Your Home',
                message: 'Learn simple ways to conserve water and reduce your utility bills',
                tone: 'educational',
                language: 'en'
            },
            timing: {
                startDate: new Date('2024-04-01').toISOString(),
                endDate: new Date('2024-04-30').toISOString(),
                frequency: 'weekly'
            },
            budget: {
                estimatedCost: 5000,
                currency: 'USD'
            },
            objectives: [
                'Increase water conservation awareness by 30%',
                'Reduce water usage by 15% in target wards',
                'Engage 1000+ residents through educational content'
            ],
            successMetrics: [
                'Email open rate > 25%',
                'Social media engagement rate > 5%',
                'Website traffic increase > 20%'
            ],
            status: client_1.CampaignStatus.ACTIVE,
            activatedAt: new Date('2024-04-01'),
            createdBy: manager.id
        }
    });
    const campaign2 = await prisma.campaign.create({
        data: {
            name: 'Road Maintenance Notice',
            description: 'Inform residents about upcoming road maintenance work in Ward 1',
            type: client_1.CampaignType.MAINTENANCE_NOTICE,
            targetAudience: {
                wards: ['Ward 1'],
                location: 'Main Street and surrounding areas'
            },
            channels: ['email', 'sms', 'social_media'],
            content: {
                subject: 'Road Maintenance Notice - Main Street',
                message: 'Road maintenance work will be conducted on Main Street from April 15-20. Please plan alternative routes.',
                tone: 'formal',
                language: 'en'
            },
            timing: {
                startDate: new Date('2024-04-10').toISOString(),
                endDate: new Date('2024-04-20').toISOString(),
                frequency: 'once'
            },
            budget: {
                estimatedCost: 2000,
                currency: 'USD'
            },
            objectives: [
                'Notify 100% of affected residents',
                'Minimize traffic disruption',
                'Ensure public safety during maintenance'
            ],
            successMetrics: [
                'Email delivery rate > 95%',
                'SMS delivery rate > 90%',
                'Social media reach > 500 people'
            ],
            status: client_1.CampaignStatus.DRAFT,
            createdBy: analyst.id
        }
    });
    console.log('✅ Campaigns created successfully');
    const socialMediaPost1 = await prisma.socialMediaPost.create({
        data: {
            platform: client_1.SocialMediaPlatform.FACEBOOK,
            content: {
                text: '💧 Water conservation tip: Fix leaky faucets to save up to 3,000 gallons of water per year! Every drop counts. #WaterConservation #MunicipalTips',
                hashtags: ['WaterConservation', 'MunicipalTips', 'Sustainability'],
                mentions: ['@MunicipalWaterDept']
            },
            scheduling: {
                scheduledAt: new Date('2024-04-15T10:00:00Z').toISOString(),
                timezone: 'UTC'
            },
            targeting: {
                audience: 'residents',
                location: 'Ward 1, Ward 2, Ward 3',
                demographics: {
                    ageGroups: ['25-65'],
                    interests: ['environment', 'sustainability']
                }
            },
            status: client_1.SocialMediaPostStatus.SCHEDULED,
            createdBy: manager.id,
            campaignId: campaign1.id
        }
    });
    const socialMediaPost2 = await prisma.socialMediaPost.create({
        data: {
            platform: client_1.SocialMediaPlatform.TWITTER,
            content: {
                text: '🚧 Road maintenance alert: Main Street will be closed April 15-20 for repairs. Please use alternative routes. Updates: municipal.gov/roadwork',
                hashtags: ['RoadMaintenance', 'TrafficAlert', 'MunicipalUpdate'],
                mentions: ['@MunicipalTransport']
            },
            status: client_1.SocialMediaPostStatus.DRAFT,
            createdBy: analyst.id,
            campaignId: campaign2.id
        }
    });
    console.log('✅ Social media posts created successfully');
    const integration1 = await prisma.integration.create({
        data: {
            name: 'Salesforce CRM Integration',
            type: client_1.IntegrationType.SALESFORCE,
            description: 'Integration with Salesforce CRM for customer data synchronization',
            config: {
                apiEndpoint: 'https://municipality.salesforce.com',
                apiVersion: 'v58.0',
                authentication: {
                    type: 'oauth',
                    credentials: {
                        clientId: 'sf_client_id',
                        clientSecret: 'sf_client_secret',
                        username: 'sf_username',
                        password: 'sf_password',
                        securityToken: 'sf_security_token'
                    }
                },
                rateLimits: {
                    requestsPerMinute: 1000,
                    requestsPerHour: 10000
                },
                retryPolicy: {
                    maxRetries: 3,
                    retryDelay: 1000
                }
            },
            dataMapping: {
                sourceFields: ['Id', 'Name', 'Email', 'Phone', 'Address'],
                targetFields: ['customerId', 'firstName', 'email', 'phone', 'address'],
                transformations: [
                    {
                        source: 'Name',
                        target: 'firstName',
                        transform: 'split_first'
                    }
                ]
            },
            syncSettings: {
                frequency: 'daily',
                batchSize: 1000,
                fullSyncSchedule: '0 2 * * *'
            },
            status: client_1.IntegrationStatus.ACTIVE,
            lastTested: new Date(),
            lastSyncAt: new Date(),
            createdBy: admin.id
        }
    });
    const integration2 = await prisma.integration.create({
        data: {
            name: 'Zendesk Support Integration',
            type: client_1.IntegrationType.ZENDESK,
            description: 'Integration with Zendesk for support ticket synchronization',
            config: {
                apiEndpoint: 'https://municipality.zendesk.com',
                apiVersion: 'v2',
                authentication: {
                    type: 'api_key',
                    credentials: {
                        subdomain: 'municipality',
                        email: 'admin@municipality.com',
                        token: 'zendesk_api_token'
                    }
                },
                rateLimits: {
                    requestsPerMinute: 700,
                    requestsPerHour: 7000
                }
            },
            syncSettings: {
                frequency: 'realtime',
                batchSize: 100
            },
            status: client_1.IntegrationStatus.ACTIVE,
            lastTested: new Date(),
            createdBy: manager.id
        }
    });
    console.log('✅ Integrations created successfully');
    const customerData1 = await prisma.customerData.create({
        data: {
            customerId: 'CUST001',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john.doe@email.com',
            phone: '+1234567890',
            address: {
                street: '123 Main Street',
                city: 'Municipality',
                state: 'State',
                zipCode: '12345',
                country: 'Country'
            },
            ward: 'Ward 1',
            suburb: 'Downtown',
            serviceHistory: [
                {
                    serviceType: 'Water',
                    date: '2024-01-15',
                    status: 'completed',
                    description: 'Water meter reading'
                }
            ],
            complaintHistory: [],
            satisfactionScores: [
                {
                    serviceType: 'Water',
                    score: 4.5,
                    date: '2024-01-15',
                    feedback: 'Excellent service'
                }
            ],
            dataSourceId: dataSource1.id
        }
    });
    const customerData2 = await prisma.customerData.create({
        data: {
            customerId: 'CUST002',
            firstName: 'Jane',
            lastName: 'Smith',
            email: 'jane.smith@email.com',
            phone: '+1234567891',
            address: {
                street: '456 Oak Avenue',
                city: 'Municipality',
                state: 'State',
                zipCode: '12346',
                country: 'Country'
            },
            ward: 'Ward 2',
            suburb: 'Uptown',
            serviceHistory: [
                {
                    serviceType: 'Electricity',
                    date: '2024-02-20',
                    status: 'completed',
                    description: 'Power outage restoration'
                }
            ],
            complaintHistory: [
                {
                    category: 'Service Quality',
                    date: '2024-03-10',
                    status: 'resolved',
                    description: 'Slow response time'
                }
            ],
            satisfactionScores: [
                {
                    serviceType: 'Electricity',
                    score: 3.8,
                    date: '2024-02-20',
                    feedback: 'Good service but could be faster'
                }
            ],
            dataSourceId: dataSource1.id
        }
    });
    console.log('✅ Customer data created successfully');
    const serviceRequest1 = await prisma.serviceRequest.create({
        data: {
            requestId: 'SR001',
            customerId: 'CUST001',
            serviceType: 'Water',
            category: 'Infrastructure',
            priority: client_1.ServicePriority.HIGH,
            status: client_1.ServiceStatus.IN_PROGRESS,
            description: 'Water leak in main street',
            location: {
                latitude: 40.7128,
                longitude: -74.0060,
                address: '123 Main Street'
            },
            ward: 'Ward 1',
            suburb: 'Downtown',
            createdAt: new Date('2024-03-15'),
            assignedTo: 'TECH001',
            recurrenceCount: 0,
            dataSourceId: dataSource1.id
        }
    });
    const serviceRequest2 = await prisma.serviceRequest.create({
        data: {
            requestId: 'SR002',
            customerId: 'CUST002',
            serviceType: 'Electricity',
            category: 'Power Outage',
            priority: client_1.ServicePriority.URGENT,
            status: client_1.ServiceStatus.RESOLVED,
            description: 'Power outage in uptown area',
            location: {
                latitude: 40.7589,
                longitude: -73.9851,
                address: '456 Oak Avenue'
            },
            ward: 'Ward 2',
            suburb: 'Uptown',
            createdAt: new Date('2024-03-20'),
            resolvedAt: new Date('2024-03-21'),
            resolutionTime: 24,
            assignedTo: 'TECH002',
            recurrenceCount: 1,
            dataSourceId: dataSource1.id
        }
    });
    console.log('✅ Service requests created successfully');
    const complaint1 = await prisma.complaint.create({
        data: {
            complaintId: 'COMP001',
            customerId: 'CUST001',
            category: 'Service Quality',
            subcategory: 'Response Time',
            priority: client_1.ServicePriority.MEDIUM,
            status: client_1.ComplaintStatus.RESOLVED,
            description: 'Slow response to water leak report',
            location: {
                latitude: 40.7128,
                longitude: -74.0060,
                address: '123 Main Street'
            },
            ward: 'Ward 1',
            suburb: 'Downtown',
            submittedAt: new Date('2024-03-16'),
            resolvedAt: new Date('2024-03-18'),
            resolutionTime: 48,
            satisfactionRating: 4,
            rootCause: 'Insufficient staffing during peak hours',
            dataSourceId: dataSource2.id
        }
    });
    const complaint2 = await prisma.complaint.create({
        data: {
            complaintId: 'COMP002',
            customerId: 'CUST002',
            category: 'Infrastructure',
            subcategory: 'Road Conditions',
            priority: client_1.ServicePriority.HIGH,
            status: client_1.ComplaintStatus.INVESTIGATING,
            description: 'Potholes on Oak Avenue causing vehicle damage',
            location: {
                latitude: 40.7589,
                longitude: -73.9851,
                address: '456 Oak Avenue'
            },
            ward: 'Ward 2',
            suburb: 'Uptown',
            submittedAt: new Date('2024-03-25'),
            dataSourceId: dataSource2.id
        }
    });
    console.log('✅ Complaints created successfully');
    await prisma.systemConfig.createMany({
        data: [
            {
                key: 'app_name',
                value: 'CRM Data Integration Platform'
            },
            {
                key: 'app_version',
                value: '1.0.0'
            },
            {
                key: 'max_file_size',
                value: 52428800
            },
            {
                key: 'allowed_file_types',
                value: ['csv', 'xlsx', 'xls', 'tsv']
            },
            {
                key: 'default_campaign_channels',
                value: ['email', 'social_media']
            },
            {
                key: 'social_media_platforms',
                value: ['facebook', 'twitter', 'instagram', 'linkedin']
            }
        ]
    });
    console.log('✅ System configuration created successfully');
    await prisma.auditLog.createMany({
        data: [
            {
                userId: admin.id,
                action: 'CREATE',
                resource: 'User',
                resourceId: admin.id,
                details: { email: admin.email, role: admin.role },
                ipAddress: '127.0.0.1',
                userAgent: 'Seeder Script'
            },
            {
                userId: admin.id,
                action: 'CREATE',
                resource: 'DataSource',
                resourceId: dataSource1.id,
                details: { name: dataSource1.name, type: dataSource1.type },
                ipAddress: '127.0.0.1',
                userAgent: 'Seeder Script'
            },
            {
                userId: manager.id,
                action: 'CREATE',
                resource: 'Campaign',
                resourceId: campaign1.id,
                details: { name: campaign1.name, type: campaign1.type },
                ipAddress: '127.0.0.1',
                userAgent: 'Seeder Script'
            }
        ]
    });
    console.log('✅ Audit logs created successfully');
    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📋 Created:');
    console.log(`- 4 users (admin, manager, analyst, viewer)`);
    console.log(`- 2 data sources`);
    console.log(`- 2 campaigns`);
    console.log(`- 2 social media posts`);
    console.log(`- 2 integrations`);
    console.log(`- 2 customer records`);
    console.log(`- 2 service requests`);
    console.log(`- 2 complaints`);
    console.log(`- System configuration`);
    console.log(`- Audit log entries`);
    console.log('\n🔑 Default login credentials:');
    console.log('Admin: admin@crmplatform.com / admin123');
    console.log('Manager: manager@crmplatform.com / manager123');
    console.log('Analyst: analyst@crmplatform.com / analyst123');
    console.log('Viewer: viewer@crmplatform.com / viewer123');
}
main()
    .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map