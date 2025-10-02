# CRM Analytics Data Template Instructions

## Overview
This template is specifically designed to work perfectly with the CRM Analytics Dashboard. The template includes all required fields and proper formatting for optimal data visualization and analysis.

## Files Provided
1. **CRM_Analytics_Template.xlsx** - Excel template with sample data and instruction sheets
2. **CRM_Analytics_Template.csv** - CSV version of the template
3. **CRM_Data_Template_Instructions.md** - This instruction file

## Required Fields for Perfect Dashboard Display

### Core Fields (Required)
| Field Name | Description | Format | Example |
|------------|-------------|---------|---------|
| `Reported Date` | When complaint was reported | YYYY-MM-DD | 2024-04-15 |
| `Date Closed` | When complaint was resolved | YYYY-MM-DD | 2024-04-17 (leave empty if still open) |
| `Due Date` | SLA deadline for resolution | YYYY-MM-DD | 2024-04-18 |
| `Area Official Name` | Full geographical area name | Text | Central Business District |
| `Area Property Name` | Short area code | Text | CBD |
| `Department` | Responsible department | Text | Public Works |
| `Category` | Main complaint category | Text | Infrastructure |
| `InsightType` | Specific complaint type | Text | Road Maintenance |
| `Reported By Channel` | How complaint was reported | Text | Phone |
| `Status` | Current complaint status | Text | Closed |
| `Complaint Description` | Detailed description | Text | Pothole on Main Street causing traffic disruption |
| `Priority` | Priority level | Text | High |

### Field Values and Validation

#### Status Values
- `Open` - Complaint is still being resolved
- `Closed` - Complaint has been resolved

#### Priority Values
- `High` - Urgent complaints requiring immediate attention
- `Medium` - Regular priority complaints
- `Low` - Less urgent complaints

#### Channel Values
- `Phone` - Reported via phone call
- `Email` - Reported via email
- `Online Portal` - Reported through online portal
- `Walk-in` - Reported in person
- `Social Media` - Reported through social media platforms

#### Department Values
Use these exact department names for consistent categorization:
- `Public Works` - Infrastructure, roads, utilities
- `Housing` - Housing-related complaints
- `Environment` - Environmental issues
- `Transport` - Transportation and traffic
- `Health` - Health services and facilities
- ` Education` - Educational services

#### Category Values
Use these exact category names:
- `Infrastructure` - Roads, bridges, utilities
- `Housing` - Housing-related issues
- `Health Services` - Health facility complaints
- `Transport` - Transportation issues
- `Environment` - Environmental complaints
- `Education` - Educational facility issues

## Data Formatting Rules

### Date Formatting
- **Always use YYYY-MM-DD format**
- Examples: `2024-04-15`, `2024-12-25`
- Never use: `04/15/2024`, `15-04-2024`, `April 15, 2024`

### Text Field Formatting
- Use exact values as specified in validation rules
- Case-sensitive: use "Public Works" not "public works"
- Avoid special characters and excessive spaces

### Empty Values
- For open complaints, leave `Date Closed` empty
- Use empty cells rather than "N/A" or "None"
- The dashboard will automatically handle empty values

## Using the Template

### Step 1: Prepare Your Data
1. Copy the sample data from the template
2. Replace with your actual complaint data
3. Ensure all dates follow YYYY-MM-DD format
4. Use exact field values as specified

### Step 2: Upload to Dashboard
1. Navigate to the CRM platform
2. Go to "Upload Data" section
3. Select your formatted file (Excel or CSV)
4. Click "Upload"

### Step 3: View Analytics
1. Go to "Analytics" tab
2. Select your uploaded data source
3. Apply filters as needed
4. View comprehensive analytics with:
   - KPIs (Total Complaints, SLA %, Resolution Time, Open vs Closed)
   - Daily trends
   - Top categories
   - SLA performance by department
   - Channel mix
   - Complaints by area

## Dashboard Features Using This Template

### Key Performance Indicators (KPIs)
- **Total Complaints**: Count of all uploaded records
- **SLA % Met**: Percentage of complaints closed within due date
- **Average Resolution Time**: Average hours from reported to closed date
- **Open vs Closed**: Split of current complaint status

### Interactive Charts
- **Daily Complaints Trend**: Line chart showing daily complaint volume
- **Top Categories**: Bar chart of most frequent complaint categories
- **SLA by Department**: Performance comparison across departments
- **Channel Mix**: Breakdown of reporting channels

### Filtering Capabilities
- Filter by data source
- Filter by area (geographical)
- Filter by department
- Filter by category
- Filter by channel
- Search functionality

## Troubleshooting

### Common Issues
1. **"Invalid time value" error**: Ensure all dates use YYYY-MM-DD format
2. **Empty charts**: Check that you're using exact field values (case-sensitive)
3. **Missing data**: Ensure all required fields are populated

### Data Quality Tips
1. Validate dates before uploading
2. Double-check department and category names
3. Ensure consistent formatting across all records
4. Use the validation rules sheet in the Excel template

## Sample Data Included

The template includes 10 sample records covering:
- All major departments (Public Works, Housing, Environment, Transport, Health, Education)
- Various complaint categories and insight types
- Mixed priority levels (High, Medium, Low)
- All reporting channels
- Both open and closed complaints
- Realistic date ranges for analytics

## Support

If you encounter any issues with the template or dashboard:
1. Check this instruction file first
2. Verify your data follows the formatting rules
3. Use the exact field values specified
4. Ensure dates are in YYYY-MM-DD format

This template ensures perfect integration with the CRM Analytics Dashboard for comprehensive complaint management and analysis.
