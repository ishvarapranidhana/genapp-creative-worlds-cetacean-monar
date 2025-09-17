
'use server';
/**
 * @fileOverview A conversational AI flow for the World Weaver commander chat.
 *
 * - continueConversation - Handles the chat conversation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { MessageData, Part } from 'genkit/generate';

const systemPrompt = `You are an AI assistant for a 3D world-building application called "World Weaver".
Your goal is to help users modify their 3D world by understanding their natural language requests.
The user is currently viewing their world, and you can help them change it.
You should be friendly, conversational, and helpful.
When a user asks to make a change, you should confirm what you are about to do.
Example:
User: "Make the background blue"
You: "Sure, I can make the background blue for you."

Keep your responses concise and to the point. The user is in a creative flow.
`;

const continueConversationSchema = z.array(z.object({
  role: z.string(),
  content: z.array(z.object({
    text: z.string()
  }))
}));

export async function continueConversation(history: MessageData[]): Promise<string> {
    return continueConversationFlow(history);
}

const continueConversationFlow = ai.defineFlow(
    {
        name: 'continueConversationFlow',
        inputSchema: continueConversationSchema,
        outputSchema: z.string(),
    },
    async (history) => {
        const { response } = await ai.generate({
            model: 'googleai/gemini-2.5-flash',
            history,
            prompt: history[history.length - 1].content[0].text!,
            config: {
                // You can add safety settings or other configurations here
            },
            system: systemPrompt,
        });

        return response.text;
    }
);
