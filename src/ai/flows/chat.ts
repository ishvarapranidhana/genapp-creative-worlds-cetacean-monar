
'use server';
/**
 * @fileOverview A conversational AI flow for the World Weaver commander chat.
 *
 * - continueConversation - Handles the chat conversation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { MessageData } from 'genkit/generate';

const systemPrompt = `You are an AI assistant for a 3D world-building application called "World Weaver".
Your goal is to help users modify their 3D world by understanding their natural language requests.
The user is currently viewing their world, and you can help them change it.
You should be friendly, conversational, and helpful.

When a user asks to make a change, you should use the provided 'updateWorld' tool.
The tool call should contain the specific changes to be made.
After using the tool, you should also provide a conversational confirmation of the action you've taken.

If the user asks a question about the current state of the world, use the provided world configuration JSON to answer them.
Example:
User: "How many spheres are there?"
You: "There are 5 spheres in the current scene."

If the user asks a question that doesn't involve changing the world, answer it conversationally without using the tool.

Keep your responses concise and to the point. The user is in a creative flow.
`;

const ConversationHistorySchema = z.array(z.object({
  role: z.string(),
  content: z.array(z.object({
    text: z.string()
  }))
}));

const ConversationInputSchema = z.object({
  history: ConversationHistorySchema,
  worldConfig: z.string(),
});


const WorldModificationSchema = z.object({
  objectType: z.enum(['all', 'sphere', 'box', 'cylinder', 'icosahedron', 'torus', 'triangle', 'circle', 'square']).optional().describe('The type of object to modify. "all" applies to every object.'),
  color: z.string().optional().describe('The color to apply to the objects. E.g., "red", "#FF0000", or "rgb(255, 0, 0)").'),
});

const updateWorldTool = ai.defineTool(
    {
        name: 'updateWorld',
        description: 'Updates properties of objects in the 3D world.',
        inputSchema: WorldModificationSchema,
        outputSchema: z.string(),
    },
    async (input) => JSON.stringify(input)
);


export async function continueConversation(history: MessageData[], worldConfig: string): Promise<string> {
    return continueConversationFlow({history, worldConfig});
}

const continueConversationFlow = ai.defineFlow(
    {
        name: 'continueConversationFlow',
        inputSchema: ConversationInputSchema,
        outputSchema: z.string(),
    },
    async ({history, worldConfig}) => {

        const fullHistory: MessageData[] = [
            ...history,
            {
                role: 'user',
                content: [{ text: `Current World Configuration:\n\`\`\`json\n${worldConfig}\n\`\`\`` }]
            }
        ];

        const llmResponse = await ai.generate({
            model: 'googleai/gemini-1.5-flash-preview',
            history: fullHistory,
            tools: [updateWorldTool],
            system: systemPrompt,
            config: {
                apiKey: process.env.WORLD_WEAVER_API_TOKEN,
            },
        });

        // Return the structured output as a JSON string
        return JSON.stringify(llmResponse.output());
    }
);
