import { supabaseService } from '../config/supabase.js';
import type { Database } from '../config/supabase.js';

export class ServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ServiceError';
    this.statusCode = statusCode;
  }
}

const supabase = supabaseService;

type MotorcycleRow = Database['public']['Tables']['motorcycles']['Row'];
type ServiceEntryRow = Database['public']['Tables']['motorcycle_service_entries']['Row'];
type TaskRow = Database['public']['Tables']['motorcycle_tasks']['Row'];
type DocumentRow = Database['public']['Tables']['motorcycle_documents']['Row'];
type WorkspaceNoteRow = Database['public']['Tables']['garage_workspace_notes']['Row'];
type GarageRow = Database['public']['Tables']['garages']['Row'];

type MotorcycleInsert = Database['public']['Tables']['motorcycles']['Insert'];
type MotorcycleUpdate = Database['public']['Tables']['motorcycles']['Update'];

type ServiceEntryInsert = Database['public']['Tables']['motorcycle_service_entries']['Insert'];
type ServiceEntryUpdate = Database['public']['Tables']['motorcycle_service_entries']['Update'];

type TaskInsert = Database['public']['Tables']['motorcycle_tasks']['Insert'];
type TaskUpdate = Database['public']['Tables']['motorcycle_tasks']['Update'];

type DocumentInsert = Database['public']['Tables']['motorcycle_documents']['Insert'];
type DocumentUpdate = Database['public']['Tables']['motorcycle_documents']['Update'];

type WorkspaceNoteInsert = Database['public']['Tables']['garage_workspace_notes']['Insert'];
type WorkspaceNoteUpdate = Database['public']['Tables']['garage_workspace_notes']['Update'];

export interface GarageBikeResponse {
  id: string;
  make: string;
  model: string;
  year: number;
  nickname: string | null;
  category: string | null;
  colorway: string | null;
  mileageKm: number | null;
  plate: string | null;
  service: {
    lastServiceISO: string | null;
    nextServiceISO: string | null;
    odometerAtServiceKm: number | null;
    focus: string[];
    nextChecklist: string[];
  };
  mods: string[];
  highlights: string[];
  isPrimary: boolean;
}

export interface GarageServiceEntryResponse {
  id: string;
  title: string;
  dateISO: string;
  summary: string | null;
}

export interface GarageUpcomingTaskResponse {
  id: string;
  label: string;
  status: 'pending' | 'done';
  dueISO: string | null;
}

export interface GarageDocumentResponse {
  id: string;
  title: string;
  status: 'valid' | 'expiring' | 'expired';
  updatedISO: string;
  expiresISO: string | null;
  storage: string | null;
}

export interface GarageDashboardResponse {
  garageId: string;
  ownerId: string;
  primaryBike: GarageBikeResponse | null;
  fleetBikes: GarageBikeResponse[];
  serviceHistory: GarageServiceEntryResponse[];
  upcomingTasks: GarageUpcomingTaskResponse[];
  documents: GarageDocumentResponse[];
  workspaceNotes: string;
}

function mapMotorcycleRow(row: MotorcycleRow): GarageBikeResponse {
  const service = {
    lastServiceISO: row.service_last_iso ?? row.last_serviced_at ?? null,
    nextServiceISO: row.service_next_iso ?? null,
    odometerAtServiceKm: row.service_odometer_km ?? null,
    focus: row.service_focus ?? [],
    nextChecklist: row.service_next_checklist ?? [],
  };

  return {
    id: row.id,
    make: row.make,
    model: row.model,
    year: row.year,
    nickname: row.nickname,
    category: row.category ?? null,
    colorway: row.colorway ?? null,
    mileageKm: row.mileage_km ?? row.odometer_km ?? null,
    plate: row.plate ?? null,
    service,
    mods: row.mods ?? [],
    highlights: row.highlights ?? [],
    isPrimary: row.is_primary,
  };
}

function mapServiceEntryRow(row: ServiceEntryRow): GarageServiceEntryResponse {
  return {
    id: row.id,
    title: row.title,
    dateISO: row.date_iso,
    summary: row.summary ?? null,
  };
}

function mapTaskRow(row: TaskRow): GarageUpcomingTaskResponse {
  return {
    id: row.id,
    label: row.label,
    status: row.status,
    dueISO: row.due_iso ?? null,
  };
}

function mapDocumentRow(row: DocumentRow): GarageDocumentResponse {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    updatedISO: row.updated_iso,
    expiresISO: row.expires_iso ?? null,
    storage: row.storage ?? null,
  };
}

function buildMotorcycleInsertPayload(
  garageId: string,
  payload: {
    make: string;
    model: string;
    year: number;
    nickname?: string | null;
    vin?: string | null;
    category?: string | null;
    colorway?: string | null;
    plate?: string | null;
    mileageKm?: number | null;
    service?: {
      lastServiceISO?: string;
      nextServiceISO?: string;
      odometerAtServiceKm?: number;
      focus?: string[];
      nextChecklist?: string[];
    };
    mods?: string[];
    highlights?: string[];
  }
): MotorcycleInsert {
  const service = payload.service ?? {};

  return {
    garage_id: garageId,
    make: payload.make,
    model: payload.model,
    year: payload.year,
    nickname: payload.nickname ?? null,
    vin: payload.vin ?? null,
    category: payload.category ?? null,
    colorway: payload.colorway ?? null,
    plate: payload.plate ?? null,
    mileage_km: payload.mileageKm ?? null,
    odometer_km: payload.mileageKm ?? null,
    service_last_iso: service.lastServiceISO ?? null,
    service_next_iso: service.nextServiceISO ?? null,
    service_odometer_km: service.odometerAtServiceKm ?? null,
    service_focus: service.focus ?? [],
    service_next_checklist: service.nextChecklist ?? [],
    mods: payload.mods ?? [],
    highlights: payload.highlights ?? [],
  };
}

function buildMotorcycleUpdatePayload(
  payload: {
    make?: string;
    model?: string;
    year?: number;
    nickname?: string | null;
    vin?: string | null;
    category?: string | null;
    colorway?: string | null;
    plate?: string | null;
    mileageKm?: number | null;
    service?: {
      lastServiceISO?: string | null;
      nextServiceISO?: string | null;
      odometerAtServiceKm?: number | null;
      focus?: string[] | null;
      nextChecklist?: string[] | null;
    };
    mods?: string[] | null;
    highlights?: string[] | null;
  }
): MotorcycleUpdate {
  const update: MotorcycleUpdate = {};

  if (payload.make !== undefined) update.make = payload.make;
  if (payload.model !== undefined) update.model = payload.model;
  if (payload.year !== undefined) update.year = payload.year;
  if (payload.nickname !== undefined) update.nickname = payload.nickname;
  if (payload.vin !== undefined) update.vin = payload.vin;
  if (payload.category !== undefined) update.category = payload.category;
  if (payload.colorway !== undefined) update.colorway = payload.colorway;
  if (payload.plate !== undefined) update.plate = payload.plate;

  if (payload.mileageKm !== undefined) {
    update.mileage_km = payload.mileageKm;
    update.odometer_km = payload.mileageKm;
  }

  if (payload.service) {
    const service = payload.service;

    if (service.lastServiceISO !== undefined) {
      update.service_last_iso = service.lastServiceISO;
      update.last_serviced_at = service.lastServiceISO;
    }

    if (service.nextServiceISO !== undefined) {
      update.service_next_iso = service.nextServiceISO;
    }

    if (service.odometerAtServiceKm !== undefined) {
      update.service_odometer_km = service.odometerAtServiceKm;
    }

    if (service.focus !== undefined) {
      update.service_focus = service.focus ?? [];
    }

    if (service.nextChecklist !== undefined) {
      update.service_next_checklist = service.nextChecklist ?? [];
    }
  }

  if (payload.mods !== undefined) {
    update.mods = payload.mods ?? [];
  }

  if (payload.highlights !== undefined) {
    update.highlights = payload.highlights ?? [];
  }

  return update;
}

export class GarageService {
  async getGarageForUser(ownerId: string): Promise<GarageRow | null> {
    const { data, error } = await supabase
      .from('garages')
      .select('*')
      .eq('owner_id', ownerId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to get garage: ${error.message}`);
    }

    return data ?? null;
  }

  async createGarageForUser(ownerId: string, garageData: { label?: string }): Promise<GarageRow | null> {
    const payload: Database['public']['Tables']['garages']['Insert'] = {
      owner_id: ownerId,
      label: garageData.label ?? 'Garage',
    };

    const { data, error } = await supabase
      .from('garages')
      .insert(payload)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to create garage: ${error.message}`);
    }

    return data ?? null;
  }

  async updateGarageForUser(ownerId: string, updateData: { label?: string }): Promise<GarageRow | null> {
    const payload: Database['public']['Tables']['garages']['Update'] = {};

    if (updateData.label !== undefined) {
      payload.label = updateData.label;
    }

    const { data, error } = await supabase
      .from('garages')
      .update(payload)
      .eq('owner_id', ownerId)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update garage: ${error.message}`);
    }

    return data ?? null;
  }

  async getWorkspaceNotes(garageId: string): Promise<string> {
    const { data, error } = await supabase
      .from('garage_workspace_notes')
      .select('*')
      .eq('garage_id', garageId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch workspace notes: ${error.message}`);
    }

    return (data as WorkspaceNoteRow | null)?.content ?? '';
  }

  async upsertWorkspaceNotes(garageId: string, content: string): Promise<WorkspaceNoteRow> {
    const payload: WorkspaceNoteInsert = {
      garage_id: garageId,
      content,
    };

    const { data, error } = await supabase
      .from('garage_workspace_notes')
      .upsert(payload, { onConflict: 'garage_id' })
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update workspace notes: ${error.message}`);
    }

    if (!data) {
      throw new Error('Workspace notes not returned after upsert');
    }

    return data as WorkspaceNoteRow;
  }

  async getDashboardByGarageId(garageId: string): Promise<GarageDashboardResponse | null> {
    const { data: garage, error: garageError } = await supabase
      .from('garages')
      .select('*')
      .eq('id', garageId)
      .maybeSingle();

    if (garageError) {
      throw new Error(`Failed to get garage: ${garageError.message}`);
    }

    if (!garage) {
      return null;
    }

    const motorcycles = await motorcycleService.getMotorcyclesByGarage(garage.id);
    const primary = motorcycles.find((m) => m.is_primary) ?? motorcycles[0] ?? null;
    const fleetSource = primary
      ? motorcycles.filter((m) => m.id !== primary.id)
      : motorcycles;

    let serviceHistory: GarageServiceEntryResponse[] = [];
    let tasks: GarageUpcomingTaskResponse[] = [];
    let documents: GarageDocumentResponse[] = [];

    if (primary) {
      const [historyRows, taskRows, documentRows] = await Promise.all([
        motorcycleService.getServiceHistoryForBike(garage.id, primary.id),
        motorcycleService.getTasksForBike(garage.id, primary.id),
        motorcycleService.getDocumentsForBike(garage.id, primary.id),
      ]);

      serviceHistory = historyRows;
      tasks = taskRows;
      documents = documentRows;
    }

    const workspaceNotes = await this.getWorkspaceNotes(garage.id);

    return {
      garageId: garage.id,
      ownerId: garage.owner_id,
      primaryBike: primary ? mapMotorcycleRow(primary) : null,
      fleetBikes: fleetSource.map(mapMotorcycleRow),
      serviceHistory,
      upcomingTasks: tasks,
      documents,
      workspaceNotes,
    };
  }
}

export class MotorcycleService {
  async getMotorcyclesByGarage(garageId: string): Promise<MotorcycleRow[]> {
    const { data, error } = await supabase
      .from('motorcycles')
      .select('*')
      .eq('garage_id', garageId)
      .is('deleted_at', null)
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get motorcycles: ${error.message}`);
    }

    return data ?? [];
  }

  private async hasPrimaryMotorcycle(garageId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('motorcycles')
      .select('id')
      .eq('garage_id', garageId)
      .is('deleted_at', null)
      .eq('is_primary', true)
      .limit(1);

    if (error) {
      throw new Error(`Failed to check primary motorcycle: ${error.message}`);
    }

    return !!data && data.length > 0;
  }

  async getMotorcycleById(id: string, garageId: string): Promise<MotorcycleRow | null> {
    const { data, error } = await supabase
      .from('motorcycles')
      .select('*')
      .eq('id', id)
      .eq('garage_id', garageId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to get motorcycle: ${error.message}`);
    }

    return data ?? null;
  }

  async setPrimaryMotorcycle(garageId: string, motorcycleId: string): Promise<MotorcycleRow> {
    const { error: clearError } = await supabase
      .from('motorcycles')
      .update({ is_primary: false })
      .eq('garage_id', garageId)
      .is('deleted_at', null);

    if (clearError) {
      throw new Error(`Failed to clear primary motorcycle: ${clearError.message}`);
    }

    const { data, error } = await supabase
      .from('motorcycles')
      .update({ is_primary: true })
      .eq('garage_id', garageId)
      .eq('id', motorcycleId)
      .is('deleted_at', null)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to set primary motorcycle: ${error.message}`);
    }

    if (!data) {
      throw new ServiceError('Motorcycle', 404);
    }

    return data;
  }

  async createMotorcycle(
    garageId: string,
    payload: {
      make: string;
      model: string;
      year: number;
      nickname?: string | null;
      vin?: string | null;
      category?: string | null;
      colorway?: string | null;
      plate?: string | null;
      mileageKm?: number | null;
      service?: {
        lastServiceISO?: string;
        nextServiceISO?: string;
        odometerAtServiceKm?: number;
        focus?: string[];
        nextChecklist?: string[];
      };
      mods?: string[];
      highlights?: string[];
      isPrimary?: boolean;
    }
  ): Promise<GarageBikeResponse> {
    const insertPayload = buildMotorcycleInsertPayload(garageId, payload);

    const { data, error } = await supabase
      .from('motorcycles')
      .insert(insertPayload)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to create motorcycle: ${error.message}`);
    }

    if (!data) {
      throw new Error('Motorcycle not returned after creation');
    }

    if (payload.isPrimary) {
      return mapMotorcycleRow(await this.setPrimaryMotorcycle(garageId, data.id));
    }

    const hasPrimary = await this.hasPrimaryMotorcycle(garageId);

    if (!hasPrimary) {
      return mapMotorcycleRow(await this.setPrimaryMotorcycle(garageId, data.id));
    }

    return mapMotorcycleRow(data);
  }

  async updateMotorcycle(
    id: string,
    garageId: string,
    payload: {
      make?: string;
      model?: string;
      year?: number;
      nickname?: string | null;
      vin?: string | null;
      category?: string | null;
      colorway?: string | null;
      plate?: string | null;
      mileageKm?: number | null;
      service?: {
        lastServiceISO?: string | null;
        nextServiceISO?: string | null;
        odometerAtServiceKm?: number | null;
        focus?: string[] | null;
        nextChecklist?: string[] | null;
      };
      mods?: string[] | null;
      highlights?: string[] | null;
      isPrimary?: boolean;
    }
  ): Promise<GarageBikeResponse | null> {
    const updatePayload = buildMotorcycleUpdatePayload(payload);

    let updated: MotorcycleRow | null = null;

    if (Object.keys(updatePayload).length > 0) {
      const { data, error } = await supabase
        .from('motorcycles')
        .update(updatePayload)
        .eq('id', id)
        .eq('garage_id', garageId)
        .is('deleted_at', null)
        .select()
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to update motorcycle: ${error.message}`);
      }

      updated = data ?? null;
    } else {
      updated = await this.getMotorcycleById(id, garageId);
    }

    if (!updated) {
      return null;
    }

    if (payload.isPrimary === true && !updated.is_primary) {
      return mapMotorcycleRow(await this.setPrimaryMotorcycle(garageId, id));
    }

    if (payload.isPrimary === false && updated.is_primary) {
      throw new ServiceError('Primary motorcycle cannot be unset without promoting another bike', 400);
    }

    return mapMotorcycleRow(updated);
  }

  async deleteMotorcycle(id: string, garageId: string): Promise<void> {
    const existing = await this.getMotorcycleById(id, garageId);

    if (!existing) {
      throw new ServiceError('Motorcycle', 404);
    }

    if (existing.is_primary) {
      throw new ServiceError('Primary motorcycle cannot be removed', 400);
    }

    const { error } = await supabase
      .from('motorcycles')
      .delete()
      .eq('id', id)
      .eq('garage_id', garageId);

    if (error) {
      throw new Error(`Failed to delete motorcycle: ${error.message}`);
    }
  }

  async getServiceHistoryForBike(garageId: string, motorcycleId: string): Promise<GarageServiceEntryResponse[]> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const { data, error } = await supabase
      .from('motorcycle_service_entries')
      .select('*')
      .eq('motorcycle_id', motorcycleId)
      .order('date_iso', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get service history: ${error.message}`);
    }

    return (data ?? []).map(mapServiceEntryRow);
  }

  async createServiceEntry(
    garageId: string,
    motorcycleId: string,
    payload: { title: string; dateISO: string; summary?: string | null }
  ): Promise<GarageServiceEntryResponse> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const insertPayload: ServiceEntryInsert = {
      motorcycle_id: motorcycleId,
      title: payload.title,
      date_iso: payload.dateISO,
      summary: payload.summary ?? null,
    };

    const { data, error } = await supabase
      .from('motorcycle_service_entries')
      .insert(insertPayload)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to create service entry: ${error.message}`);
    }

    if (!data) {
      throw new Error('Service entry not returned after creation');
    }

    return mapServiceEntryRow(data);
  }

  async updateServiceEntry(
    garageId: string,
    motorcycleId: string,
    entryId: string,
    payload: { title?: string; dateISO?: string; summary?: string | null }
  ): Promise<GarageServiceEntryResponse | null> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const updatePayload: ServiceEntryUpdate = {};

    if (payload.title !== undefined) updatePayload.title = payload.title;
    if (payload.dateISO !== undefined) updatePayload.date_iso = payload.dateISO;
    if (payload.summary !== undefined) updatePayload.summary = payload.summary;

    const { data, error } = await supabase
      .from('motorcycle_service_entries')
      .update(updatePayload)
      .eq('id', entryId)
      .eq('motorcycle_id', motorcycleId)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update service entry: ${error.message}`);
    }

    return data ? mapServiceEntryRow(data) : null;
  }

  async deleteServiceEntry(garageId: string, motorcycleId: string, entryId: string): Promise<void> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const { error } = await supabase
      .from('motorcycle_service_entries')
      .delete()
      .eq('id', entryId)
      .eq('motorcycle_id', motorcycleId);

    if (error) {
      throw new Error(`Failed to delete service entry: ${error.message}`);
    }
  }

  async getTasksForBike(garageId: string, motorcycleId: string): Promise<GarageUpcomingTaskResponse[]> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const { data, error } = await supabase
      .from('motorcycle_tasks')
      .select('*')
      .eq('motorcycle_id', motorcycleId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get tasks: ${error.message}`);
    }

    return (data ?? []).map(mapTaskRow);
  }

  async createTask(
    garageId: string,
    motorcycleId: string,
    payload: { label: string; status?: 'pending' | 'done'; dueISO?: string | null }
  ): Promise<GarageUpcomingTaskResponse> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const insertPayload: TaskInsert = {
      motorcycle_id: motorcycleId,
      label: payload.label,
      status: payload.status ?? 'pending',
      due_iso: payload.dueISO ?? null,
    };

    const { data, error } = await supabase
      .from('motorcycle_tasks')
      .insert(insertPayload)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to create task: ${error.message}`);
    }

    if (!data) {
      throw new Error('Task not returned after creation');
    }

    return mapTaskRow(data);
  }

  async updateTask(
    garageId: string,
    motorcycleId: string,
    taskId: string,
    payload: { label?: string; status?: 'pending' | 'done'; dueISO?: string | null }
  ): Promise<GarageUpcomingTaskResponse | null> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const updatePayload: TaskUpdate = {};

    if (payload.label !== undefined) updatePayload.label = payload.label;
    if (payload.status !== undefined) updatePayload.status = payload.status;
    if (payload.dueISO !== undefined) updatePayload.due_iso = payload.dueISO;

    const { data, error } = await supabase
      .from('motorcycle_tasks')
      .update(updatePayload)
      .eq('id', taskId)
      .eq('motorcycle_id', motorcycleId)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update task: ${error.message}`);
    }

    return data ? mapTaskRow(data) : null;
  }

  async deleteTask(garageId: string, motorcycleId: string, taskId: string): Promise<void> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const { error } = await supabase
      .from('motorcycle_tasks')
      .delete()
      .eq('id', taskId)
      .eq('motorcycle_id', motorcycleId);

    if (error) {
      throw new Error(`Failed to delete task: ${error.message}`);
    }
  }

  async getDocumentsForBike(garageId: string, motorcycleId: string): Promise<GarageDocumentResponse[]> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const { data, error } = await supabase
      .from('motorcycle_documents')
      .select('*')
      .eq('motorcycle_id', motorcycleId)
      .order('updated_iso', { ascending: false });

    if (error) {
      throw new Error(`Failed to get documents: ${error.message}`);
    }

    return (data ?? []).map(mapDocumentRow);
  }

  async createDocument(
    garageId: string,
    motorcycleId: string,
    payload: { title: string; status: 'valid' | 'expiring' | 'expired'; updatedISO: string; expiresISO?: string | null; storage?: string | null }
  ): Promise<GarageDocumentResponse> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const insertPayload: DocumentInsert = {
      motorcycle_id: motorcycleId,
      title: payload.title,
      status: payload.status,
      updated_iso: payload.updatedISO,
      expires_iso: payload.expiresISO ?? null,
      storage: payload.storage ?? null,
    };

    const { data, error } = await supabase
      .from('motorcycle_documents')
      .insert(insertPayload)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to create document: ${error.message}`);
    }

    if (!data) {
      throw new Error('Document not returned after creation');
    }

    return mapDocumentRow(data);
  }

  async updateDocument(
    garageId: string,
    motorcycleId: string,
    documentId: string,
    payload: {
      title?: string;
      status?: 'valid' | 'expiring' | 'expired';
      updatedISO?: string;
      expiresISO?: string | null;
      storage?: string | null;
    }
  ): Promise<GarageDocumentResponse | null> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const updatePayload: DocumentUpdate = {};

    if (payload.title !== undefined) updatePayload.title = payload.title;
    if (payload.status !== undefined) updatePayload.status = payload.status;
    if (payload.updatedISO !== undefined) updatePayload.updated_iso = payload.updatedISO;
    if (payload.expiresISO !== undefined) updatePayload.expires_iso = payload.expiresISO;
    if (payload.storage !== undefined) updatePayload.storage = payload.storage;

    const { data, error } = await supabase
      .from('motorcycle_documents')
      .update(updatePayload)
      .eq('id', documentId)
      .eq('motorcycle_id', motorcycleId)
      .select()
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update document: ${error.message}`);
    }

    return data ? mapDocumentRow(data) : null;
  }

  async deleteDocument(garageId: string, motorcycleId: string, documentId: string): Promise<void> {
    await this.ensureMotorcycleOwnership(garageId, motorcycleId);

    const { error } = await supabase
      .from('motorcycle_documents')
      .delete()
      .eq('id', documentId)
      .eq('motorcycle_id', motorcycleId);

    if (error) {
      throw new Error(`Failed to delete document: ${error.message}`);
    }
  }

  private async ensureMotorcycleOwnership(garageId: string, motorcycleId: string): Promise<void> {
    const motorcycle = await this.getMotorcycleById(motorcycleId, garageId);

    if (!motorcycle) {
      throw new ServiceError('Motorcycle', 404);
    }
  }
}

export const garageService = new GarageService();
export const motorcycleService = new MotorcycleService();
