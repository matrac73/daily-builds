"""Discord adapter: listens for ``bb`` messages and answers with an embed card.

This is the only module that needs the third-party ``discord.py`` package, so
it is imported lazily and the rest of the project stays standard-library only.
"""

from __future__ import annotations

import io

from .card import render_png
from .commands import BattleshipBot, Reply
from .render import render_text

EMBED_COLOR = 0x1D3B5C
CARD_FILENAME = "board.png"


def run(token: str, text_only: bool = False) -> None:
    """Connect to Discord and serve games until interrupted.

    Each player gets their own game per channel. With ``text_only`` the board
    is sent as a monospace table instead of an image card.
    """
    try:
        import discord
    except ImportError as exc:
        raise SystemExit(
            'discord.py is not installed. Run: pip install "discord.py>=2.3"'
        ) from exc

    intents = discord.Intents.default()
    intents.message_content = True
    client = discord.Client(
        intents=intents, allowed_mentions=discord.AllowedMentions.none()
    )
    bot = BattleshipBot()

    @client.event
    async def on_ready() -> None:
        print(f"Logged in as {client.user} — type `bb help` in a channel to play.")

    @client.event
    async def on_message(message: discord.Message) -> None:
        if message.author.bot:
            return
        reply = bot.handle((message.channel.id, message.author.id), message.content)
        if reply is None:
            return
        embed = discord.Embed(description=_description(reply, text_only), colour=EMBED_COLOR)
        embed.set_author(name=f"{message.author.display_name}'s game")
        if reply.board is None or text_only:
            await message.channel.send(embed=embed)
            return
        card = io.BytesIO(render_png(reply.board, reply.reveal))
        embed.set_image(url=f"attachment://{CARD_FILENAME}")
        await message.channel.send(
            embed=embed, file=discord.File(card, filename=CARD_FILENAME)
        )

    client.run(token)


def _description(reply: Reply, text_only: bool) -> str:
    if reply.board is None or not text_only:
        return reply.message
    return f"{reply.message}\n```\n{render_text(reply.board, reply.reveal)}\n```"
