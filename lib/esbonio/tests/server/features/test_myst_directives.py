from __future__ import annotations

from unittest import mock

import pytest
from lsprotocol import types
from pygls.workspace import TextDocument

from esbonio import server
from esbonio.server.features.myst.directives import MystDirectives
from esbonio.sphinx_agent.types import MYST_DIRECTIVE


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "text, expected",
    [
        # Opening a new code block
        ("```", True),
        ("```\n```\n\n```", True),
        ("```{note}\n```\n```", True),
        ("```inline``` text\n```", True),
        # Closing a fence
        ("```python\npass\n```", False),
        ("```{note}\ntext\n```", False),
        ("````{note}\n```python\npass\n```\n````", False),
        # Nested inside a directive
        ("````{note}\n```", True),
    ],
)
async def test_code_block_completion(text: str, expected: bool):
    """Only suggest ``code-block`` arguments when opening a new code block."""
    doc = TextDocument(uri="file:///index.md", source=text)
    line = len(doc.lines) - 1
    match = MYST_DIRECTIVE.match(doc.lines[line])
    assert match is not None

    context = server.CompletionContext(
        uri=mock.Mock(),
        doc=doc,
        match=match,
        position=types.Position(line=line, character=len(doc.lines[line])),
        language="markdown",
        capabilities=types.ClientCapabilities(),
    )

    feature = MystDirectives(mock.Mock(), mock.Mock())
    with mock.patch.object(feature, "complete_arguments") as complete_arguments:
        await feature.completion(context)

    assert complete_arguments.called == expected
