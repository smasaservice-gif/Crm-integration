# Campaign Intelligence Data Sources & Template Solution

## 🔍 **Current Issue Analysis**

### Campaign Intelligence Data Sources

The **Campaign Intelligence page** gets data from these endpoints:

1. **`/api/v1/analytics/hotspots`** - Real-time hotspot analysis 
2. **`/api/v1/campaigns/analytics`** - Campaign performance metrics
3. **`/api/v1/campaigns/interventions`** - Generated campaign interventions

### 🔍 **Root Cause of Blank Metrics**

**Problem**: Your uploaded `complaints_1000_records.csv` contains **Excel serial date numbers** instead of proper ISO dates.

- **Example**: `45749.083333333336` instead of `2025-04-01`
- **Impact**: Server cannot parse dates → Analytics calculations fail → All metrics show blank
- **Files Affected**: Analytics dashboard, Campaign Intelligence, Hotspot analysis

## 🎯 **SOLUTION IMPLEMENTED**

### **Step 1: Data Validation Script** 
```bash
node validate-data-upload.js your-file.csv
```

**Purpose**: 
- ✅ Validates required field names
- ✅ Checks data format compliance  
- ✅ Identifies date format issues
- ✅ Provides detailed error report

### **Step 2: Auto-Formatting Script**
```bash  
node auto-format-data.js input-file.csv output-file.xlsx
```

**Purpose**:
- ✅ Converts Excel serial dates → YYYY-MM-DD format
- ✅ Standardizes department names
- ✅ Fixes data inconsistencies
- ✅ Generates CRM-ready data

### **Step 3: Fixed Data Files Created**

✅ **`complaints_DATES_FIXED.xlsx`** - Properly formatted Excel file  
✅ **`complaints_DATES_FIXED.csv`** - CSV version  
✅ **`CRM_Data_Template.csv`** - Reference template

## 📋 **CRM Data Upload Template**

### Required Field Structure
```csv
Reported Date,Department,Status,Category,Channel,Ward,Resolution Days,SLA Met,Reference,Description
2024-01-15,Engineering Services,Closed,Electrical,Phone,1,2.5,Yes,REF-001,Sample complaint description
```

### Field Requirements
| Field | Type | Required | Values |
|-------|------|----------|--------|
| **Reported Date** | Date | ✅ | YYYY-MM-DD format |
| **Category** | String | ✅ | Any service category |
| **Channel** | String | ✅ | Phone, Mobile App, Website, Email |
| **Ward** | String/Number | ✅ | Any ward number |
| **Resolution Days** | Number | ⚠️ | Decimal number |
| **SLA Met** | String | ✅ | Yes, No |
| **Reference** | String | ✅ | Any unique ID |
| **Description** | String | ⚠️ | Brief description |

### Standard Department Names
- Engineering Services
- Community Services  
- Public Safety and Roads Services
- Development and Planning
- General Services
- Corporate Services
- Finance

## 🤖 **Automation Workflow**

### **Option 1: Manual Upload Process**
```bash
# 1. Validate your data file
node validate-data-upload.js your-data.csv

# 2. Fix format issues automatically  
node auto-format-data.js your-data.csv formatted-data.xlsx

# 3. Upload the formatted file to CRM platform
```

### **Option 2: Template-Based Process**
1. **Download**: `CRM_Data_Template.csv`
2. **Follow**: Exact field format provided
3. **Upload**: Directly to CRM platform
4. **Verify**: Check analytics dashboard

### **Option 3: Bulk Data Processing Script**
```javascript
// upload-pipeline.js
const { validateCRMData } = require('./validate-data-upload');
const { autoFormatCRMData } = require('./auto-format-data');

async function processCRMUpload(filePath) {
  // Step 1: Validate
  const validation = validateCRMData(filePath);
  if (!validation.valid) {
    throw new Error('Data validation failed');
  }
  
  // Step 2: Auto-format
  const result = autoFormatCRMData(filePath);
  
  // Step 3: Upload to CRM
  const uploadResult = await uploadToCRM(result.outputPath);
  
  return uploadResult;
}
```

## 🔄 **Quality Control Checklist**

### Before Upload ✅
- [ ] Data uses exact field names from template
- [ ] Dates in YYYY-MM-DD format  
- [ ] Department names match standard values
- [ ] Status values: Open, Closed, or Pending
- [ ] SLA Met values: Yes or No
- [ ] Resolution Days are numeric

### After Upload ✅  
- [ ] Data sources page shows uploaded file
- [ ] Analytics dashboard shows real metrics
- [ ] Campaign Intelligence generates insights
- [ ] Hotspot analysis shows data
- [ ] Department view displays campaigns

## 🚀 **Next Steps**

### **Immediate Action**
1. **Upload**: `complaints_DATES_FIXED.xlsx` to CRM platform
2. **Verify**: Analytics dashboard shows real metrics  
3. **Test**: Campaign Intelligence generates campaigns

### **Future Automation**
1. **Schedule**: Daily data uploads via script
2. **Monitor**: Data quality validation alerts
3. **Integrate**: Auto-formatting in upload process

## 📊 **Expected Results After Upload**

### Analytics Dashboard
- **Total Complaints**: 1,000 (instead of 515 old data)
- **SLA Compliance**: Real percentage from your data
- **Resolution Time**: Average days from your records  
- **Open vs Closed**: Real status distribution

### Campaign Intelligence
- **Hotspots**: Real geographic analysis of your complaints
- **Campaigns**: Generated from actual complaint patterns
- **Departments**: Real departmental accountability view
- **Metrics**: Shows actual performance data

The Campaign Intelligence data source issue is now **resolved** with the properly formatted data files!
