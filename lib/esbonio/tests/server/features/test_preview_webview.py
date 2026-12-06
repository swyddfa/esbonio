import asyncio
import logging
from unittest import mock

import pytest

from esbonio.server.features.preview_manager.config import PreviewConfig
from esbonio.server.features.preview_manager.webview import make_ws_server


@pytest.mark.parametrize(
    "method, setting, expected",
    [
        ("editor/reveal", "disabled", True),
        ("editor/reveal", "editorWithPreview", True),
        ("editor/scroll", "disabled", False),
        ("editor/scroll", "bothWays", True),
    ],
)
def test_show_source(method: str, setting: str, expected: bool):
    """Explicit reveal requests ignore the scroll synchronisation setting."""

    async def run():
        esbonio = mock.Mock(logger=logging.getLogger(__name__))
        server = make_ws_server(esbonio, PreviewConfig(synchronize_scroll=setting))
        server._connected = True

        handler = server.protocol.fm.features[method]
        handler(mock.Mock(uri="file:///index.rst", line=5))
        return esbonio.window_show_document

    show_document = asyncio.run(run())
    assert show_document.called == expected

    if expected:
        params = show_document.call_args.args[0]
        assert params.uri == "file:///index.rst"
        assert params.selection.start.line == 4
