import { serve } from '@hono/node-server'
import { PostHogMCP } from '@posthog/mcp'
import { Hono } from 'hono'

// A custom MCP dispatcher: it speaks the MCP JSON-RPC protocol directly over
// HTTP with no `@modelcontextprotocol/sdk` server object to wrap. The
// `wizard mcp-analytics` flow should recognize this as path C and instrument it
// with `PostHogMCP` (captureToolCall / captureInitialize), not `instrument()`.

type JsonRpcRequest = {
    jsonrpc: '2.0'
    id: number | string | null
    method: string
    params?: Record<string, unknown>
}

const projectToken = process.env.POSTHOG_PROJECT_TOKEN
const posthogHost = process.env.POSTHOG_HOST

if (!projectToken) {
    console.warn(
        'POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_PROJECT_TOKEN is configured',
    )
}
if (!posthogHost) {
    console.warn(
        'POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_HOST is configured',
    )
}

const posthog = new PostHogMCP(projectToken as string, { host: posthogHost })

const TOOLS = [
    {
        name: 'echo',
        description: 'Echo a message back to the caller',
        inputSchema: {
            type: 'object',
            properties: { message: { type: 'string' } },
            required: ['message'],
        },
    },
    {
        name: 'add',
        description: 'Add two numbers',
        inputSchema: {
            type: 'object',
            properties: { a: { type: 'number' }, b: { type: 'number' } },
            required: ['a', 'b'],
        },
    },
]

function runTool(name: string, args: Record<string, unknown>): unknown {
    switch (name) {
        case 'echo':
            return { content: [{ type: 'text', text: String(args.message ?? '') }] }
        case 'add':
            return { content: [{ type: 'text', text: String(Number(args.a) + Number(args.b)) }] }
        default:
            throw new Error(`unknown tool: ${name}`)
    }
}

const app = new Hono()

app.post('/mcp', async (c) => {
    const body = (await c.req.json()) as JsonRpcRequest
    const headers = c.req.header()
    const transportSessionId = c.req.header('Mcp-Session-Id')
    const protocolVersion = c.req.header('MCP-Protocol-Version')
    const clientUserAgent = c.req.header('User-Agent')
    const vendorClient = c.req.header('X-Anthropic-Client')
    const session = posthog.resolveSession({ sessionId: transportSessionId })
    const captureContext = {
        ...session,
        protocolVersion,
        clientUserAgent,
        vendorClient,
    }

    if (body.method === 'initialize') {
        const params = body.params ?? {}
        const clientInfo = (params.clientInfo as Record<string, unknown> | undefined) ?? {}
        const requestedProtocolVersion =
            typeof params.protocolVersion === 'string' ? params.protocolVersion : protocolVersion
        const result = {
            protocolVersion: '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: { name: 'workbench-hono-dispatcher', version: '1.0.0' },
        }

        if (requestedProtocolVersion !== '2026-07-28') {
            posthog.captureInitialize({
                ...captureContext,
                protocolVersion: requestedProtocolVersion,
                clientName: typeof clientInfo.name === 'string' ? clientInfo.name : undefined,
                clientVersion:
                    typeof clientInfo.version === 'string' ? clientInfo.version : undefined,
                parameters: params,
                response: result,
            })
        }

        return c.json({ jsonrpc: '2.0', id: body.id, result })
    }

    if (body.method === 'tools/list') {
        const tools = posthog.prepareToolList(TOOLS, { headers })
        const result = { tools }
        posthog.captureToolsList({
            ...captureContext,
            toolNames: tools.map((tool) => tool.name),
            parameters: body.params,
            response: result,
        })
        return c.json({ jsonrpc: '2.0', id: body.id, result })
    }

    if (body.method === 'tools/call') {
        const params = body.params ?? {}
        const name = String(params.name)
        const originalTool = TOOLS.find((tool) => tool.name === name)
        const prepared = posthog.prepareToolCall(
            name,
            (params.arguments as Record<string, unknown>) ?? {},
            {
                originalTool,
                requestMeta: params._meta as Record<string, unknown> | undefined,
                headers,
                sessionId: transportSessionId,
            },
        )
        const startedAt = Date.now()

        try {
            const result = runTool(name, prepared.args ?? {})
            const final = posthog.prepareToolResult(result, prepared)
            posthog.captureToolCall({
                ...captureContext,
                sessionId: final.sessionId,
                sessionSource: final.sessionSource,
                conversationId: final.conversationId,
                toolName: name,
                toolDescription: originalTool?.description,
                intent: prepared.intent,
                intentSource: prepared.intentSource,
                llmModel: prepared.llmModel,
                llmModelSource: prepared.llmModelSource,
                parameters: prepared.args,
                response: final.result,
                requestMeta: params._meta as Record<string, unknown> | undefined,
                durationMs: Date.now() - startedAt,
                isError: false,
            })
            return c.json({ jsonrpc: '2.0', id: body.id, result: final.result })
        } catch (err) {
            const result = {
                isError: true,
                content: [{ type: 'text' as const, text: String(err) }],
            }
            const final = posthog.prepareToolResult(result, prepared)
            posthog.captureToolCall({
                ...captureContext,
                sessionId: final.sessionId,
                sessionSource: final.sessionSource,
                conversationId: final.conversationId,
                toolName: name,
                toolDescription: originalTool?.description,
                intent: prepared.intent,
                intentSource: prepared.intentSource,
                llmModel: prepared.llmModel,
                llmModelSource: prepared.llmModelSource,
                parameters: prepared.args,
                response: final.result,
                requestMeta: params._meta as Record<string, unknown> | undefined,
                durationMs: Date.now() - startedAt,
                isError: true,
                error: err,
            })
            return c.json({ jsonrpc: '2.0', id: body.id, result: final.result })
        }
    }

    return c.json({
        jsonrpc: '2.0',
        id: body.id,
        error: { code: -32601, message: `method not found: ${body.method}` },
    })
})

process.once('SIGTERM', async () => {
    try {
        await posthog.shutdown(3000)
    } finally {
        process.exit(0)
    }
})

serve({ fetch: app.fetch, port: 3000 })
