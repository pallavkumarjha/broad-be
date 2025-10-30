import { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import {
  CreateGarageSchema,
  UpdateGarageSchema,
  CreateMotorcycleSchema,
  UpdateMotorcycleSchema,
  CreateServiceEntrySchema,
  UpdateServiceEntrySchema,
  CreateTaskSchema,
  UpdateTaskSchema,
  CreateDocumentSchema,
  UpdateDocumentSchema,
  UpdateWorkspaceNotesSchema,
  UuidSchema,
} from '../schemas/index.js';
import {
  garageService,
  motorcycleService,
  ServiceError,
} from '../services/garage.js';
import { authenticateUser } from '../middleware/auth.js';
import { CommonErrors, successResponse } from '../utils/response.js';

const UpdatePrimaryBikeSchema = UpdateMotorcycleSchema.extend({
  bikeId: UuidSchema,
});

function isEmptyObject(value: Record<string, unknown> | undefined | null) {
  return !value || Object.keys(value).length === 0;
}

function handleValidation<T>(
  schema: z.ZodSchema<T>,
  payload: unknown,
  reply: FastifyReply
): T | null {
  const parsed = schema.safeParse(payload ?? {});

  if (!parsed.success) {
    reply
      .code(400)
      .send(CommonErrors.VALIDATION_ERROR(parsed.error.flatten()));
    return null;
  }

  return parsed.data;
}

function ensureAuthenticatedUser(request: any, reply: FastifyReply) {
  if (!request.user) {
    reply.code(401).send(CommonErrors.UNAUTHORIZED());
    return null;
  }

  return request.user;
}

async function requireUserGarage(request: any, reply: FastifyReply) {
  const user = ensureAuthenticatedUser(request, reply);
  if (!user) {
    return null;
  }

  try {
    const garage = await garageService.getGarageForUser(user.id);

    if (!garage) {
      reply.code(404).send(CommonErrors.NOT_FOUND('Garage'));
      return null;
    }

    return { garage, user };
  } catch (error) {
    request.log.error({ err: error }, 'Failed to load garage');
    reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    return null;
  }
}

function handleServiceError(reply: FastifyReply, error: unknown) {
  if (error instanceof ServiceError) {
    if (error.statusCode === 404) {
      reply.code(404).send(CommonErrors.NOT_FOUND(error.message));
      return;
    }

    reply
      .code(error.statusCode)
      .send(CommonErrors.BAD_REQUEST(error.message));
    return;
  }

  reply.code(500).send(CommonErrors.INTERNAL_ERROR());
}

export async function garageRoutes(fastify: FastifyInstance) {
  // Check if garage exists for authenticated user
  fastify.get('/status', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const user = ensureAuthenticatedUser(request, reply);
    if (!user) {
      return;
    }

    try {
      const garage = await garageService.getGarageForUser(user.id);
      return reply.send(
        successResponse({
          found: !!garage,
          garageId: garage?.id ?? null,
        })
      );
    } catch (error) {
      request.log.error({ err: error }, 'Failed to check garage status');
      return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    }
  });

  // Fetch garage dashboard by garage id
  fastify.get('/:garageId', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const user = ensureAuthenticatedUser(request, reply);
    if (!user) {
      return;
    }

    const params = handleValidation(
      z.object({ garageId: UuidSchema }),
      request.params,
      reply
    );

    if (!params) {
      return;
    }

    const { garageId } = params;

    try {
      const dashboard = await garageService.getDashboardByGarageId(garageId);

      const isOwner = dashboard?.ownerId === user.id;

      return reply.send(
        successResponse({
          found: !!dashboard && isOwner,
          garageId,
          ownerId: dashboard?.ownerId ?? null,
          primaryBike: isOwner ? dashboard?.primaryBike ?? null : null,
          fleetBikes: isOwner ? dashboard?.fleetBikes ?? [] : [],
          serviceHistory: isOwner ? dashboard?.serviceHistory ?? [] : [],
          upcomingTasks: isOwner ? dashboard?.upcomingTasks ?? [] : [],
          documents: isOwner ? dashboard?.documents ?? [] : [],
          workspaceNotes: isOwner ? dashboard?.workspaceNotes ?? '' : '',
        })
      );
    } catch (error) {
      request.log.error({ err: error }, 'Failed to fetch garage dashboard by id');
      return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    }
  });

  // Create garage (if none exists)
  fastify.post('/', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const user = ensureAuthenticatedUser(request, reply);
    if (!user) {
      return;
    }

    const payload = handleValidation(CreateGarageSchema, request.body, reply);
    if (!payload) {
      return;
    }

    try {
      const existing = await garageService.getGarageForUser(user.id);
      if (existing) {
        return reply
          .code(409)
          .send(CommonErrors.CONFLICT('Garage already exists for this user'));
      }

      const garage = await garageService.createGarageForUser(user.id, payload);
      return reply.code(201).send(successResponse({ garage }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to create garage');
      return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    }
  });

  // Create garage and return ID for first-time setup
  fastify.post('/create', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const user = ensureAuthenticatedUser(request, reply);
    if (!user) {
      return;
    }

    const payload = handleValidation(CreateGarageSchema, request.body, reply);
    if (!payload) {
      return;
    }

    try {
      const existing = await garageService.getGarageForUser(user.id);
      if (existing) {
        return reply
          .code(200)
          .send(successResponse({ garageId: existing.id }));
      }

      const garage = await garageService.createGarageForUser(user.id, payload);

      if (!garage) {
        return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
      }

      return reply.status(201).send(successResponse({ garageId: garage.id }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to create garage');
      return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    }
  });

  // Update garage metadata (label)
  fastify.put('/', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(UpdateGarageSchema, request.body, reply);
    if (!payload) {
      return;
    }

    if (isEmptyObject(payload)) {
      return reply
        .code(400)
        .send(CommonErrors.BAD_REQUEST('No fields provided'));
    }

    try {
      const garage = await garageService.updateGarageForUser(
        context.user.id,
        payload
      );

      if (!garage) {
        return reply.code(404).send(CommonErrors.NOT_FOUND('Garage'));
      }

      return reply.send(successResponse({ garage }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to update garage');
      return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    }
  });

  // Update primary bike details
  fastify.put('/primary-bike', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(UpdatePrimaryBikeSchema, request.body, reply);
    if (!payload) {
      return;
    }

    const { bikeId, ...update } = payload;

    if (isEmptyObject(update)) {
      return reply
        .code(400)
        .send(CommonErrors.BAD_REQUEST('No fields provided'));
    }

    try {
      const existing = await motorcycleService.getMotorcycleById(
        bikeId,
        context.garage.id
      );

      if (!existing) {
        return reply.code(404).send(CommonErrors.NOT_FOUND('Motorcycle'));
      }

      if (!existing.is_primary) {
        return reply
          .code(400)
          .send(CommonErrors.BAD_REQUEST('Only the primary bike can be updated here'));
      }

      const bike = await motorcycleService.updateMotorcycle(
        bikeId,
        context.garage.id,
        update
      );

      if (!bike) {
        return reply.code(404).send(CommonErrors.NOT_FOUND('Motorcycle'));
      }

      return reply.send(successResponse({ bike }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to update primary bike');
      handleServiceError(reply, error);
    }
  });

  // Create secondary/fleet bike
  fastify.post('/bikes', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(CreateMotorcycleSchema, request.body, reply);
    if (!payload) {
      return;
    }

    try {
      const bike = await motorcycleService.createMotorcycle(
        context.garage.id,
        payload
      );
      return reply.code(201).send(successResponse({ bike }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to create motorcycle');
      handleServiceError(reply, error);
    }
  });

  // Update bike (can also promote to primary)
  fastify.put('/bikes/:id', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(UpdateMotorcycleSchema, request.body, reply);
    if (!payload) {
      return;
    }

    if (isEmptyObject(payload)) {
      return reply
        .code(400)
        .send(CommonErrors.BAD_REQUEST('No fields provided'));
    }

    const { id } = request.params;

    try {
      const bike = await motorcycleService.updateMotorcycle(
        id,
        context.garage.id,
        payload
      );

      if (!bike) {
        return reply.code(404).send(CommonErrors.NOT_FOUND('Motorcycle'));
      }

      return reply.send(successResponse({ bike }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to update motorcycle');
      handleServiceError(reply, error);
    }
  });

  // Delete secondary bike
  fastify.delete('/bikes/:id', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const { id } = request.params;

    try {
      await motorcycleService.deleteMotorcycle(id, context.garage.id);
      return reply.send(successResponse({ deleted: true }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to delete motorcycle');
      handleServiceError(reply, error);
    }
  });

  // Service history CRUD
  fastify.post('/bikes/:id/service-history', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(CreateServiceEntrySchema, request.body, reply);
    if (!payload) {
      return;
    }

    const { id } = request.params;

    try {
      const entry = await motorcycleService.createServiceEntry(
        context.garage.id,
        id,
        payload
      );

      return reply.code(201).send(successResponse({ entry }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to create service entry');
      handleServiceError(reply, error);
    }
  });

  fastify.put('/bikes/:id/service-history/:entryId', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(UpdateServiceEntrySchema, request.body, reply);
    if (!payload) {
      return;
    }

    if (isEmptyObject(payload)) {
      return reply
        .code(400)
        .send(CommonErrors.BAD_REQUEST('No fields provided'));
    }

    const { id, entryId } = request.params;

    try {
      const entry = await motorcycleService.updateServiceEntry(
        context.garage.id,
        id,
        entryId,
        payload
      );

      if (!entry) {
        return reply.code(404).send(CommonErrors.NOT_FOUND('Service entry'));
      }

      return reply.send(successResponse({ entry }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to update service entry');
      handleServiceError(reply, error);
    }
  });

  fastify.delete('/bikes/:id/service-history/:entryId', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const { id, entryId } = request.params;

    try {
      await motorcycleService.deleteServiceEntry(
        context.garage.id,
        id,
        entryId
      );
      return reply.send(successResponse({ deleted: true }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to delete service entry');
      handleServiceError(reply, error);
    }
  });

  // Upcoming tasks CRUD
  fastify.post('/bikes/:id/tasks', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(CreateTaskSchema, request.body, reply);
    if (!payload) {
      return;
    }

    const { id } = request.params;

    try {
      const task = await motorcycleService.createTask(
        context.garage.id,
        id,
        payload
      );

      return reply.code(201).send(successResponse({ task }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to create task');
      handleServiceError(reply, error);
    }
  });

  fastify.put('/bikes/:id/tasks/:taskId', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(UpdateTaskSchema, request.body, reply);
    if (!payload) {
      return;
    }

    if (isEmptyObject(payload)) {
      return reply
        .code(400)
        .send(CommonErrors.BAD_REQUEST('No fields provided'));
    }

    const { id, taskId } = request.params;

    try {
      const task = await motorcycleService.updateTask(
        context.garage.id,
        id,
        taskId,
        payload
      );

      if (!task) {
        return reply.code(404).send(CommonErrors.NOT_FOUND('Task'));
      }

      return reply.send(successResponse({ task }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to update task');
      handleServiceError(reply, error);
    }
  });

  fastify.delete('/bikes/:id/tasks/:taskId', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const { id, taskId } = request.params;

    try {
      await motorcycleService.deleteTask(context.garage.id, id, taskId);
      return reply.send(successResponse({ deleted: true }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to delete task');
      handleServiceError(reply, error);
    }
  });

  // Documents CRUD
  fastify.post('/bikes/:id/documents', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(CreateDocumentSchema, request.body, reply);
    if (!payload) {
      return;
    }

    const { id } = request.params;

    try {
      const document = await motorcycleService.createDocument(
        context.garage.id,
        id,
        payload
      );

      return reply.code(201).send(successResponse({ document }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to create document');
      handleServiceError(reply, error);
    }
  });

  fastify.put('/bikes/:id/documents/:documentId', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(UpdateDocumentSchema, request.body, reply);
    if (!payload) {
      return;
    }

    if (isEmptyObject(payload)) {
      return reply
        .code(400)
        .send(CommonErrors.BAD_REQUEST('No fields provided'));
    }

    const { id, documentId } = request.params;

    try {
      const document = await motorcycleService.updateDocument(
        context.garage.id,
        id,
        documentId,
        payload
      );

      if (!document) {
        return reply.code(404).send(CommonErrors.NOT_FOUND('Document'));
      }

      return reply.send(successResponse({ document }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to update document');
      handleServiceError(reply, error);
    }
  });

  fastify.delete('/bikes/:id/documents/:documentId', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const { id, documentId } = request.params;

    try {
      await motorcycleService.deleteDocument(
        context.garage.id,
        id,
        documentId
      );
      return reply.send(successResponse({ deleted: true }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to delete document');
      handleServiceError(reply, error);
    }
  });

  // Workspace notes
  fastify.get('/workspace-notes', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    try {
      const workspaceNotes = await garageService.getWorkspaceNotes(
        context.garage.id
      );
      return reply.send(successResponse({ workspaceNotes }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to fetch workspace notes');
      return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    }
  });

  fastify.put('/workspace-notes', { preHandler: authenticateUser }, async (request: any, reply: FastifyReply) => {
    const context = await requireUserGarage(request, reply);
    if (!context) {
      return;
    }

    const payload = handleValidation(UpdateWorkspaceNotesSchema, request.body, reply);
    if (!payload) {
      return;
    }

    try {
      const updated = await garageService.upsertWorkspaceNotes(
        context.garage.id,
        payload.content ?? ''
      );

      return reply.send(successResponse({ workspaceNotes: updated.content }));
    } catch (error) {
      request.log.error({ err: error }, 'Failed to update workspace notes');
      return reply.code(500).send(CommonErrors.INTERNAL_ERROR());
    }
  });
}
