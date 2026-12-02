import type { Express, Request, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { getDatabase } from '../database/schema';
import { dashboardRoutes } from './dashboard-stats';

export type OpenDashboardDatabase = () => DatabaseSync;

export function registerDashboardApi(
  app: Express,
  openDatabase: OpenDashboardDatabase = getDatabase,
): void {
  for (const { path, label, query } of dashboardRoutes) {
    app.get(`/api/dashboard/${path}`, (_req: Request, res: Response): void => {
      let database: DatabaseSync | undefined;
      try {
        database = openDatabase();
        res.json(query(database));
      } catch (error) {
        console.error(`Error fetching ${label}:`, error);
        res.status(500).json({ error: `Failed to fetch ${label}` });
      } finally {
        database?.close();
      }
    });
  }
}
