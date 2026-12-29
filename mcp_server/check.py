import asyncio, os, sys, tempfile, json
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

raw = "Alice emailed alice@example.com twice. Alice reported error 503."
expected = "[Person_1] emailed [Email_1] twice. [Person_1] reported error 503."

async def check(draft):
    params = StdioServerParameters(command=sys.executable,args=[str(Path(__file__).with_name("server.py"))],
        env={"PROMPTGUARD_DRAFT":str(draft) if draft else ""})
    async with stdio_client(params) as (read, write), ClientSession(read, write) as client:
        await client.initialize()
        tools = {t.name for t in (await client.list_tools()).tools}
        assert tools == {"redact_text","inspect_text"} | ({"masked_draft"} if draft else set())
        async def call(name,args):
            response = await client.call_tool(name,args)
            assert not response.isError
            return json.loads(response.content[0].text)
        assert (await call("redact_text",{"text":raw}))["text"]==expected
        counts = await call("inspect_text",{"text":raw})
        assert counts=={"masked":3,"categories":{"Person":2,"Email":1}}
        assert (await client.call_tool("redact_text",{"text":"a"*40001})).isError
        if draft:
            draft.unlink()
            result = await call("masked_draft",{})
            assert result["text"]==expected
            print(json.dumps({"input":raw,"result":result}))

asyncio.run(check(None))
with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)/"demo.txt"
    path.write_text(raw,encoding="utf8")
    asyncio.run(check(path))
