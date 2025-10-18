const {PrismaClient} = require('../generated/prisma');
const prisma = new PrismaClient();

class WebhookProcessorService {
    async processWebhookEvent(webhookEventId, eventType, payload){
        try{
            console.log(`Processing webhook event: ${webhookEventId} (${eventType})`);

            //Update status to processing
            await prisma.webhookEvent.update({
                where:{id: webhookEventId},
                data: {status: 'PROCESSING'}
            });
            //Process based on event type
            switch(eventType){
                case 'push':
                    await this.processPushEvent(webhookEventId, payload);
                    break;
                
                case 'issues':
                    await this.processIssueEvent(webhookEventId, payload);
                    break;
                    
                case 'pull_request':
                    await this.processPullRequestEvent(webhookEventId, payload);
                    break;
                    
                default:
                    console.log(`Event type '${eventType}' not yet implemented`);
            }
            // update status to processed
            await prisma.webhookEvent.update({
                where:{id: webhookEventId},
                data: {
                    status: 'PROCESSED',
                    processedAt: new Date()
                }
            });
            console.log(`Successfully processed: ${webhookEventId}`);
            return {success: true};

        }catch(error){
            console.error(`FAILED to process the webhook ${webhookEventId}:`, error);
            //update status to failed
            await prisma.webhookEvent.update({
                where:{id: webhookEventId},
                data: {status: 'FAILED'}
            });

            throw error;
        }
    }

    async processPushEvent(webhookEventId, payload){
        try{
            const repository = await this.getRepository(payload.repository.id);
            const pusher = await this.ensureUser(payload.pusher);

            const pushdata = {
                webhookEventId,
                repositoryId: repository.id,
                pusherId: pusher?.id,
                ref: payload.ref,
                beforeSha: payload.before,
                afterSha: payload.after,
                commitCount: payload.commits?.length || 0,
                isForced: payload.forced || false
            }

            await prisma.pushEvent.create({data:pushdata});
            console.log(`Push event created: ${payload.commits?.length || 0} commits`);

        }catch(error){
            console.error('Error processing push event:', error);
            throw error;
        }
    }

    async processIssueEvent(webhookEventId, payload){
        try{
            const repository = await this.getRepository(payload.repository.id);
            const creator = await this.ensureUser(payload.issue.user)
            const assignee = payload.issue.assignee?await this.ensureUser(payload.issue.assignee):null;

            const issueData = {
                webhookEventId,
                repositoryId: repository.id,
                issueNumber: payload.issue.number,
                action: payload.action,
                title: payload.issue.title,
                body: payload.issue.body,
                state: payload.issue.state,
                assigneeId: assignee?.id,
                creatorId: creator?.id
            }

            await prisma.issueEvent.create({data:issueData});
            console.log(`Issue event created ${payload.issue.number} - ${payload.action}`);

        }catch(error){
            console.error('Error processing Issue Event:', error);
            throw error;
        }
    }

    async processPullRequestEvent(webhookEventId, payload){
        try{
            const repository = await this.getRepository(payload.repository.id);
            const creator = await this.ensureUser(payload.pull_request.user);

            const prdata = {
                webhookEventId,
                repositoryId: repository.id,
                prNumber: payload.number,
                action: payload.action,
                title: payload.pull_request.title,
                body: payload.body,
                state: payload.pull_request.state,
                isMerged: payload.pull_request.merged || false,
                creatorId: creator?.id,
                baseBranch: payload.pull_request.base.ref,
                headBranch: payload.pull_request.head.ref
            }

            await prisma.pullRequestEvent.create({data: prdata});
            console.log(`PR event created: ${payload.pull_request.number} - ${payload.action}`);
            
        }catch(error){
            console.error('Error processing Pull request event:', error);
            throw error;
        }
    }
    // HELPER fns
    async getRepository(githubId){
        return await prisma.repository.findUnique({
            where: {githubId}
        });
    }

    async ensureUser(userData){
        if(!userData) return null;
        try{
            let user = await prisma.user.findUnique({
                where: {githubId: userData.id}
            });

            if(!user){
                user = await prisma.user.create({
                    data:{
                        githubId: userData.id,
                        login: userData.login,
                        name: userData.name || null,
                        email: userData.email || null,
                        avatarUrl: userData.avatarUrl || null
                    }
                });
                return user;
            }

        }catch(error){
            console.error('Error ensuring user', error);
            return null;
        }
    }
}

module.exports = new WebhookProcessorService();