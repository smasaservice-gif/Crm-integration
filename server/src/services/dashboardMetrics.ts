import { prisma } from '@/utils/database';
import { logger } from '@/utils/logger';

export interface DashboardMetrics {
  totalCalls: number;
  closedCalls: number;
  resolutionRate: number;
  performanceByDepartment: Array<{
    department: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }>;
  callsByWard: Array<{
    ward: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }>;
  callsByType: Array<{
    type: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }>;
  topWards: Array<{
    ward: string;
    callCount: number;
  }>;
  topTypes: Array<{
    type: string;
    callCount: number;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    status: string;
    ward: string;
    createdAt: Date;
  }>;
}

export class DashboardMetricsService {
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    try {
      // Get all service requests (calls)
      const allCalls = await prisma.serviceRequest.findMany({
        include: {
          customerData: true,
        },
      });

      const totalCalls = allCalls.length;
      const closedCalls = allCalls.filter(call => 
        call.status === 'closed' || call.status === 'resolved'
      ).length;
      const resolutionRate = totalCalls > 0 ? (closedCalls / totalCalls) * 100 : 0;

      // Performance by Department
      const departmentStats = this.calculateDepartmentStats(allCalls);

      // Calls by Ward
      const wardStats = this.calculateWardStats(allCalls);

      // Calls by Type
      const typeStats = this.calculateTypeStats(allCalls);

      // Top Wards
      const topWards = wardStats
        .sort((a, b) => b.totalCalls - a.totalCalls)
        .slice(0, 5);

      // Top Types
      const topTypes = typeStats
        .sort((a, b) => b.totalCalls - a.totalCalls)
        .slice(0, 5);

      // Recent Activity
      const recentActivity = allCalls
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10)
        .map(call => ({
          id: call.id,
          type: call.type,
          status: call.status,
          ward: call.ward || 'Unknown',
          createdAt: call.createdAt,
        }));

      return {
        totalCalls,
        closedCalls,
        resolutionRate: Math.round(resolutionRate * 100) / 100,
        performanceByDepartment: departmentStats,
        callsByWard: wardStats,
        callsByType: typeStats,
        topWards: topWards.map(w => ({ ward: w.ward, callCount: w.totalCalls })),
        topTypes: topTypes.map(t => ({ type: t.type, callCount: t.totalCalls })),
        recentActivity,
      };
    } catch (error) {
      logger.error('Error calculating dashboard metrics:', error);
      throw error;
    }
  }

  private calculateDepartmentStats(calls: any[]): Array<{
    department: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }> {
    const departmentMap = new Map<string, { total: number; closed: number }>();

    calls.forEach(call => {
      const department = call.department || 'General';
      const current = departmentMap.get(department) || { total: 0, closed: 0 };
      current.total++;
      if (call.status === 'closed' || call.status === 'resolved') {
        current.closed++;
      }
      departmentMap.set(department, current);
    });

    return Array.from(departmentMap.entries()).map(([department, stats]) => ({
      department,
      totalCalls: stats.total,
      closedCalls: stats.closed,
      resolutionRate: stats.total > 0 ? Math.round((stats.closed / stats.total) * 100 * 100) / 100 : 0,
    }));
  }

  private calculateWardStats(calls: any[]): Array<{
    ward: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }> {
    const wardMap = new Map<string, { total: number; closed: number }>();

    calls.forEach(call => {
      const ward = call.ward || 'Unknown';
      const current = wardMap.get(ward) || { total: 0, closed: 0 };
      current.total++;
      if (call.status === 'closed' || call.status === 'resolved') {
        current.closed++;
      }
      wardMap.set(ward, current);
    });

    return Array.from(wardMap.entries()).map(([ward, stats]) => ({
      ward,
      totalCalls: stats.total,
      closedCalls: stats.closed,
      resolutionRate: stats.total > 0 ? Math.round((stats.closed / stats.total) * 100 * 100) / 100 : 0,
    }));
  }

  private calculateTypeStats(calls: any[]): Array<{
    type: string;
    totalCalls: number;
    closedCalls: number;
    resolutionRate: number;
  }> {
    const typeMap = new Map<string, { total: number; closed: number }>();

    calls.forEach(call => {
      const type = call.type || 'General';
      const current = typeMap.get(type) || { total: 0, closed: 0 };
      current.total++;
      if (call.status === 'closed' || call.status === 'resolved') {
        current.closed++;
      }
      typeMap.set(type, current);
    });

    return Array.from(typeMap.entries()).map(([type, stats]) => ({
      type,
      totalCalls: stats.total,
      closedCalls: stats.closed,
      resolutionRate: stats.total > 0 ? Math.round((stats.closed / stats.total) * 100 * 100) / 100 : 0,
    }));
  }

  async getDataSources(): Promise<any[]> {
    try {
      const dataSources = await prisma.dataSource.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          uploadedBy: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      });

      return dataSources.map(source => ({
        id: source.id,
        name: source.name,
        type: source.type,
        recordCount: source.recordCount,
        status: source.status,
        uploadedAt: source.createdAt,
        uploadedBy: source.uploadedBy,
      }));
    } catch (error) {
      logger.error('Error fetching data sources:', error);
      throw error;
    }
  }

  async getDataQualityMetrics(): Promise<{
    totalRecords: number;
    completeRecords: number;
    incompleteRecords: number;
    qualityScore: number;
    dataSources: number;
  }> {
    try {
      const customerData = await prisma.customerData.findMany();
      const dataSources = await prisma.dataSource.findMany();

      const totalRecords = customerData.length;
      const completeRecords = customerData.filter(record => 
        record.firstName && record.lastName && record.email && record.phone
      ).length;
      const incompleteRecords = totalRecords - completeRecords;
      const qualityScore = totalRecords > 0 ? (completeRecords / totalRecords) * 100 : 0;

      return {
        totalRecords,
        completeRecords,
        incompleteRecords,
        qualityScore: Math.round(qualityScore * 100) / 100,
        dataSources: dataSources.length,
      };
    } catch (error) {
      logger.error('Error calculating data quality metrics:', error);
      throw error;
    }
  }
}

export const dashboardMetricsService = new DashboardMetricsService();
