const { PrismaClient } = require('../generated/prisma');
const queueService = require("./queueService");

const prisma = new PrismaClient();

class WebhookIngestionService {
  async ingestWebhook(headers, payload) {
    try {
      const eventType = headers["x-github-event"] || "unknown";
      const deliveryId = headers["x-github-delivery"];
      //const signature = headers["x-hub-signature-256"];

      console.log(`Processing ${eventType} event (delivery: ${deliveryId})`);

      if (deliveryId) {
        const existing = await prisma.webhookEvent.findUnique({
          where: { deliveryId },
        });

        if (existing) {
          console.log(`Duplicate delivery detected : ${deliveryId}`);
          return {
            success: true,
            message: "Duplicate event ignored",
            eventID: existing.id,
            isDuplicate: true,
          };
        }
      }

      //Extracting repo info for quick indexing and queries
      let repositoryId = null;
      if (payload.repository) {
        repositoryId = await this.ensureRepository(payload.repository);
      }
      // store raw webhook event (status: RECEIVED)
      const webhookEvent = await prisma.webhookEvent.create({
        data: {
          deliveryId,
          eventType,
          repositoryId,
          status: "RECEIVED",
          rawPayload: payload,
          receivedAt: new Date(),
        },
      });

      console.log(`Stored webhook event: ${webhookEvent.id}`);

      //Enqueue for processing
      await queueService.enqueueWebhookEvent(
        webhookEvent.id,
        eventType,
        payload
      );
      return {
        success: true,
        message: "Webhook received and queued successfully",
        eventId: webhookEvent.id,
        eventType,
        isDuplicate: false,
      };
    } catch (error) {
      console.error("Webhook ingestion failed: ", error);
      throw error;
    }
  }

  async ensureRepository(repoData) {
    try {
      let repository = await prisma.repository.findUnique({
        where: { githubId: repoData.id },
      });

      if (!repository) {
        repository = await prisma.repository.create({
          data: {
            githubId: repoData.id,
            name: repoData.name,
            fullname: repoData.full_name,
            description: repoData.description,
            isPrivate: repoData.private || false,
            defaultBranch: repoData.default_branch,
          },
        });

        console.log(`Created new repository: ${repository.fullname}`);
      }
      return repository.id;
    } catch (error) {
      console.error("Failed to ensure repository: ", error);
      return null;
    }
  }
}

module.exports = new WebhookIngestionService();
