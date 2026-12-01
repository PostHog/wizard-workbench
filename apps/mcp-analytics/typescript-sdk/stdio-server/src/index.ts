import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { instrument } from '@posthog/mcp'
import { PostHog } from 'posthog-node'
import { z } from 'zod'

const projectToken = process.env.POSTHOG_PROJECT_TOKEN
if (!projectToken) {
    process.stderr.write('warning: POSTHOG_PROJECT_TOKEN is not set; MCP analytics are disabled\n')
}

const posthog = new PostHog(projectToken!, {
    host: process.env.POSTHOG_HOST,
})

const server = new McpServer({ name: 'workbench-stdio-server', version: '1.0.0' })
instrument(server, posthog)

server.tool(
    'echo',
    'Echo a message back to the caller',
    { message: z.string() },
    async ({ message }) => ({ content: [{ type: 'text', text: message }] })
)

server.tool(
    'add',
    'Add two numbers',
    { a: z.number(), b: z.number() },
    async ({ a, b }) => ({ content: [{ type: 'text', text: String(a + b) }] })
)

let shuttingDown = false

async function shutdown(): Promise<void> {
    if (shuttingDown) return
    shuttingDown = true

    try {
        await posthog.shutdown(3000)
    } finally {
        process.exit(0)
    }
}

process.on('SIGTERM', shutdown)
process.stdin.once('end', shutdown)

async function main(): Promise<void> {
    const transport = new StdioServerTransport()
    await server.connect(transport)
    // STDIO transport: never write to stdout (it is the protocol channel).
}

main().catch((err) => {
    process.stderr.write(`fatal: ${String(err)}\n`)
    process.exit(1)
})
