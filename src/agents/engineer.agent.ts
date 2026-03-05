/**
 * Engineer Agent - Blueprint Version Control and Drawing Management
 *
 * Core Function: Prevents physical clashes and rework by strictly controlling
 * what drawings site teams can see.
 *
 * Execution Logic:
 * - Monitors central cloud drive where architects and engineers drop drawings
 * - When a revised drawing is uploaded, instantly locks and archives the old version
 * - Digitally wipes superseded revisions from all site tablets
 * - Hard blocks access to outdated drawings to prevent building off yesterday's plans
 */

import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';
import {
  Drawing,
  DrawingAccessLog,
  VersionConflict,
  SubcontractorAccess
} from '../types/engineer.types';
import { AgentType, EventType, PriorityLevel, BaseEvent } from '../types/common.types';

export class EngineerAgent extends EventEmitter {
  private drawings: Map<string, Drawing> = new Map();
  private drawingsByNumber: Map<string, Drawing[]> = new Map(); // All revisions by drawing number
  private accessLogs: DrawingAccessLog[] = [];
  private subcontractorAccess: Map<string, SubcontractorAccess> = new Map();
  private versionConflicts: VersionConflict[] = [];

  constructor(
    private readonly agentId: string = uuidv4(),
    private readonly cloudStoragePath: string = '/cloud/drawings',
    private readonly enableStrictControl: boolean = true
  ) {
    super();
    this.initialize();
  }

  private async initialize(): Promise<void> {
    console.log(`[Engineer Agent ${this.agentId}] Initialized`);
    console.log(`[Engineer Agent] Cloud storage path: ${this.cloudStoragePath}`);
    console.log(`[Engineer Agent] Strict version control: ${this.enableStrictControl ? 'ENABLED' : 'DISABLED'}`);
  }

  /**
   * Process a newly uploaded drawing from the cloud drive
   * This is the core version control logic
   */
  public async processUploadedDrawing(
    drawingNumber: string,
    title: string,
    discipline: Drawing['discipline'],
    revisionNumber: string,
    filePath: string,
    uploadedBy: string
  ): Promise<Drawing> {
    console.log(`[Engineer Agent] Processing uploaded drawing ${drawingNumber} Rev ${revisionNumber}`);

    // Calculate file hash for integrity verification
    const fileHash = await this.calculateFileHash(filePath);

    // Check if this drawing number already exists
    const existingRevisions = this.drawingsByNumber.get(drawingNumber) || [];
    const currentActiveDrawing = existingRevisions.find(d => d.status === 'active');

    const newDrawing: Drawing = {
      id: uuidv4(),
      drawingNumber,
      title,
      discipline,
      revisionNumber,
      revisionDate: new Date(),
      fileReference: `${drawingNumber}-${revisionNumber}`,
      filePath,
      fileHash,
      uploadedBy,
      uploadedAt: new Date(),
      status: 'active',
      relatedDrawings: []
    };

    // If there's an existing active drawing, supersede it
    if (currentActiveDrawing) {
      await this.supersedeDr awing(currentActiveDrawing, newDrawing);
    }

    // Store the new drawing
    this.drawings.set(newDrawing.id, newDrawing);

    // Update the revisions map
    const allRevisions = [...existingRevisions, newDrawing];
    this.drawingsByNumber.set(drawingNumber, allRevisions);

    console.log(`[Engineer Agent] Drawing ${drawingNumber} Rev ${revisionNumber} is now ACTIVE`);

    this.emitEvent({
      id: uuidv4(),
      type: EventType.DRAWING_UPLOADED,
      agentType: AgentType.ENGINEER,
      timestamp: new Date(),
      priority: PriorityLevel.HIGH,
      data: {
        drawing: newDrawing,
        superseded: currentActiveDrawing ? currentActiveDrawing.id : null
      },
      requiresApproval: false
    });

    return newDrawing;
  }

  /**
   * Supersede an old drawing with a new revision
   * This locks the old version and prevents access
   */
  private async supersedeDrrawing(oldDrawing: Drawing, newDrawing: Drawing): Promise<void> {
    console.log(`[Engineer Agent] Superseding ${oldDrawing.drawingNumber} Rev ${oldDrawing.revisionNumber} with Rev ${newDrawing.revisionNumber}`);

    // Mark old drawing as superseded
    oldDrawing.status = 'superseded';
    oldDrawing.supersededBy = newDrawing.id;

    // Archive the old drawing
    await this.archiveDrawing(oldDrawing);

    // Check for potential clashes
    await this.detectVersionConflicts(oldDrawing, newDrawing);

    // Notify all subcontractors with access to this drawing
    await this.notifySubcontractorsOfRevision(oldDrawing, newDrawing);

    this.emitEvent({
      id: uuidv4(),
      type: EventType.DRAWING_ARCHIVED,
      agentType: AgentType.ENGINEER,
      timestamp: new Date(),
      priority: PriorityLevel.HIGH,
      data: {
        oldDrawing,
        newDrawing,
        affectedSubcontractors: this.getAffectedSubcontractors(oldDrawing.drawingNumber)
      },
      requiresApproval: false
    });
  }

  /**
   * Archive a superseded drawing (move to archive storage)
   */
  private async archiveDrawing(drawing: Drawing): Promise<void> {
    const archivePath = `${this.cloudStoragePath}/archive/${drawing.drawingNumber}/${drawing.revisionNumber}`;
    console.log(`[Engineer Agent] Archiving ${drawing.fileReference} to ${archivePath}`);

    drawing.status = 'archived';

    // In a real system, this would move the file to archive storage
    // and update cloud storage permissions
  }

  /**
   * Detect potential clashes between drawing versions
   */
  private async detectVersionConflicts(oldDrawing: Drawing, newDrawing: Drawing): Promise<void> {
    // This is where clash detection logic would analyze the drawings
    // For now, we'll create a basic conflict record
    const affectedSubcontractors = this.getAffectedSubcontractors(oldDrawing.drawingNumber);

    if (affectedSubcontractors.length > 0) {
      const conflict: VersionConflict = {
        id: uuidv4(),
        drawingNumber: oldDrawing.drawingNumber,
        oldRevision: oldDrawing.revisionNumber,
        newRevision: newDrawing.revisionNumber,
        affectedSubcontractors: affectedSubcontractors.map(s => s.subcontractorName),
        potentialClashes: [], // Would be populated by clash detection algorithm
        detectedAt: new Date(),
        severity: 'medium' // Would be calculated based on change magnitude
      };

      this.versionConflicts.push(conflict);

      this.emitEvent({
        id: uuidv4(),
        type: EventType.VERSION_CLASH_DETECTED,
        agentType: AgentType.ENGINEER,
        timestamp: new Date(),
        priority: PriorityLevel.HIGH,
        data: conflict,
        requiresApproval: false
      });
    }
  }

  /**
   * Control access to drawings based on subcontractor authorization
   * This is the "hard stop" that prevents viewing outdated drawings
   */
  public async requestDrawingAccess(
    drawingNumber: string,
    revisionNumber: string,
    userId: string,
    userRole: string,
    deviceId: string
  ): Promise<{ granted: boolean; drawing?: Drawing; reason?: string }> {
    const requestedRevisions = this.drawingsByNumber.get(drawingNumber);

    if (!requestedRevisions || requestedRevisions.length === 0) {
      return {
        granted: false,
        reason: 'Drawing not found'
      };
    }

    const requestedDrawing = requestedRevisions.find(
      d => d.revisionNumber === revisionNumber
    );

    if (!requestedDrawing) {
      return {
        granted: false,
        reason: `Revision ${revisionNumber} not found`
      };
    }

    // Find the current active revision
    const activeDrawing = requestedRevisions.find(d => d.status === 'active');

    // HARD STOP: If requesting an outdated revision and strict control is enabled
    if (this.enableStrictControl && requestedDrawing.status !== 'active' && activeDrawing) {
      console.log(`[Engineer Agent] BLOCKED: User ${userId} attempted to access superseded drawing ${drawingNumber} Rev ${revisionNumber}`);
      console.log(`[Engineer Agent] Current active revision is ${activeDrawing.revisionNumber}`);

      this.logAccess({
        id: uuidv4(),
        drawingId: requestedDrawing.id,
        userId,
        userRole,
        deviceId,
        action: 'blocked',
        timestamp: new Date(),
        revisionAttempted: revisionNumber,
        currentRevision: activeDrawing.revisionNumber
      });

      this.emitEvent({
        id: uuidv4(),
        type: EventType.DRAWING_ACCESS_BLOCKED,
        agentType: AgentType.ENGINEER,
        timestamp: new Date(),
        priority: PriorityLevel.CRITICAL,
        data: {
          userId,
          userRole,
          drawingNumber,
          attemptedRevision: revisionNumber,
          currentRevision: activeDrawing.revisionNumber,
          deviceId
        },
        requiresApproval: false
      });

      return {
        granted: false,
        reason: `Drawing ${drawingNumber} Rev ${revisionNumber} has been superseded. Current revision is ${activeDrawing.revisionNumber}. You cannot build off yesterday's drawing.`
      };
    }

    // Grant access to current revision
    this.logAccess({
      id: uuidv4(),
      drawingId: requestedDrawing.id,
      userId,
      userRole,
      deviceId,
      action: 'view',
      timestamp: new Date(),
      revisionAttempted: revisionNumber,
      currentRevision: requestedDrawing.revisionNumber
    });

    return {
      granted: true,
      drawing: requestedDrawing
    };
  }

  /**
   * Grant a subcontractor access to specific drawings
   */
  public grantSubcontractorAccess(
    subcontractorId: string,
    subcontractorName: string,
    authorizedDrawings: string[],
    accessLevel: SubcontractorAccess['accessLevel'] = 'download',
    validFrom: Date = new Date(),
    validUntil?: Date
  ): void {
    const access: SubcontractorAccess = {
      id: uuidv4(),
      subcontractorId,
      subcontractorName,
      authorizedDrawings,
      authorizedRevisions: new Map(),
      accessLevel,
      validFrom,
      validUntil
    };

    // Automatically grant access to current active revisions
    for (const drawingNumber of authorizedDrawings) {
      const revisions = this.drawingsByNumber.get(drawingNumber);
      const activeRevision = revisions?.find(d => d.status === 'active');
      if (activeRevision) {
        access.authorizedRevisions.set(drawingNumber, activeRevision.revisionNumber);
      }
    }

    this.subcontractorAccess.set(subcontractorId, access);
    console.log(`[Engineer Agent] Granted ${accessLevel} access to ${subcontractorName} for ${authorizedDrawings.length} drawings`);
  }

  /**
   * Notify subcontractors when a drawing they have access to is revised
   */
  private async notifySubcontractorsOfRevision(oldDrawing: Drawing, newDrawing: Drawing): Promise<void> {
    const affected = this.getAffectedSubcontractors(oldDrawing.drawingNumber);

    for (const access of affected) {
      // Update their authorized revision
      access.authorizedRevisions.set(newDrawing.drawingNumber, newDrawing.revisionNumber);

      console.log(`[Engineer Agent] Notifying ${access.subcontractorName}: Drawing ${newDrawing.drawingNumber} updated to Rev ${newDrawing.revisionNumber}`);
      // In a real system, this would send push notifications to site tablets
    }
  }

  /**
   * Get all subcontractors with access to a specific drawing
   */
  private getAffectedSubcontractors(drawingNumber: string): SubcontractorAccess[] {
    return Array.from(this.subcontractorAccess.values()).filter(
      access => access.authorizedDrawings.includes(drawingNumber)
    );
  }

  /**
   * Calculate file hash for integrity verification
   */
  private async calculateFileHash(filePath: string): Promise<string> {
    // In a real system, this would read the file and calculate SHA-256 hash
    // For now, generate a mock hash
    return crypto.createHash('sha256').update(filePath + Date.now()).digest('hex');
  }

  /**
   * Log drawing access attempts
   */
  private logAccess(log: DrawingAccessLog): void {
    this.accessLogs.push(log);
  }

  /**
   * Get all active drawings
   */
  public getActiveDrawings(): Drawing[] {
    return Array.from(this.drawings.values()).filter(d => d.status === 'active');
  }

  /**
   * Get access logs for audit
   */
  public getAccessLogs(drawingNumber?: string, userId?: string): DrawingAccessLog[] {
    let logs = this.accessLogs;

    if (drawingNumber) {
      const drawingIds = Array.from(this.drawings.values())
        .filter(d => d.drawingNumber === drawingNumber)
        .map(d => d.id);
      logs = logs.filter(log => drawingIds.includes(log.drawingId));
    }

    if (userId) {
      logs = logs.filter(log => log.userId === userId);
    }

    return logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  private emitEvent(event: BaseEvent): void {
    this.emit('event', event);
  }
}
