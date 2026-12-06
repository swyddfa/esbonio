export namespace Server {
  export const DEFAULT_SELECTOR = [
    { scheme: 'file', language: 'restructuredtext' },
    { scheme: 'file', language: 'markdown' },
    // { scheme: 'file', language: 'python' }
  ]
}

export namespace Commands {
  export const OPEN_PREVIEW = "esbonio.preview.open"
  export const OPEN_PREVIEW_TO_SIDE = "esbonio.preview.openSide"
  export const SHOW_SOURCE = "esbonio.preview.showSource"
  export const PREVIEW_FILE = "esbonio.server.previewFile"
  export const SET_SCROLL_BEHAVIOUR = "esbonio.preview.setScrollingBehavior"

  export const RESTART_SERVER = "esbonio.server.restart"

  export const RESTART_SPHINX = "esbonio.sphinx.restart"
  export const RESTART_SPHINX_PROMPT = "esbonio.sphinx.selectProcessToRestart"

  export const PYTHON_SELECT_INTERPRETER = "python.setInterpreter"
}

/**
 * Events that are internal to the language client.
 */
export namespace Events {
  export const SERVER_START = "server/start"
  export const SERVER_STOP = "server/stop"

  export const PREVIEW_READY = "preview/ready"

  export const PYTHON_ENV_CHANGE = "python/envChange"
}

/**
 * JSON-RPC notifications that may be sent between client and server.
 */
export namespace Notifications {
  export const SCROLL_EDITOR = "editor/scroll"
  export const VIEW_SCROLL = "view/scroll"

  export const SPHINX_CLIENT_CREATED = "sphinx/clientCreated"
  export const SPHINX_CLIENT_ERRORED = "sphinx/clientErrored"
  export const SPHINX_CLIENT_DESTROYED = "sphinx/clientDestroyed"
  export const SPHINX_APP_CREATED = "sphinx/appCreated"
}
