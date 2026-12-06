import * as fs from 'fs'
import * as path from 'path'
import * as vscode from 'vscode'
import { Commands, Events, Notifications } from '../common/constants'
import { Logger } from '../common/log'
import { AppCreatedNotification, ClientCreatedNotification, ClientDestroyedNotification, EsbonioClient } from './client'
import { PythonManager } from './python'

const SELECTOR = [{ language: 'restructuredtext' }, { language: 'markdown' }]

interface SphinxProcess {
  scope: string
  command: string[]
  version?: string
}

/**
 * Shows the Python interpreter used to build the current document, and offers a way to
 * change it without having to open a Python file first.
 */
export class InterpreterStatus {

  public readonly item: vscode.LanguageStatusItem

  private processes: Map<string, SphinxProcess> = new Map()

  constructor(
    private logger: Logger,
    context: vscode.ExtensionContext,
    client: EsbonioClient,
    private python: PythonManager,
  ) {
    this.item = vscode.languages.createLanguageStatusItem('esbonio.interpreter', SELECTOR)
    this.item.name = 'Esbonio Python Interpreter'
    context.subscriptions.push(this.item)

    client.addHandler(Notifications.SPHINX_CLIENT_CREATED, (params: ClientCreatedNotification) => {
      this.processes.set(params.id, { scope: params.scope, command: params.config.pythonCommand.command })
      this.update()
    })
    client.addHandler(Notifications.SPHINX_APP_CREATED, (params: AppCreatedNotification) => {
      let process = this.processes.get(params.id)
      if (process) {
        process.version = params.application.python
        this.update()
      }
    })
    client.addHandler(Notifications.SPHINX_CLIENT_DESTROYED, (params: ClientDestroyedNotification) => {
      this.processes.delete(params.id)
      this.update()
    })
    client.addHandler(Events.SERVER_STOP, (_: any) => {
      this.processes.clear()
      this.update()
    })

    python.addHandler(Events.PYTHON_ENV_CHANGE, (_: any) => { this.update() })

    context.subscriptions.push(
      vscode.window.onDidChangeActiveTextEditor(() => this.update()),
      vscode.workspace.onDidChangeConfiguration(event => {
        if (event.affectsConfiguration('esbonio')) {
          this.update()
        }
      })
    )

    this.update()
  }

  /**
   * Refresh the status item to match the active document.
   */
  async update() {
    try {
      await this.render(vscode.window.activeTextEditor?.document.uri)
    } catch (err) {
      this.logger.error(`Unable to update the interpreter status: ${err}`)
    }
  }

  private async render(uri?: vscode.Uri) {
    let process = this.findProcess(uri)
    let configured = vscode.workspace.getConfiguration('esbonio', uri).get<any>('sphinx.pythonCommand')

    // The interpreter the server falls back to when nothing else is configured.
    let fallback = (await this.python.getServerOptions())?.command
    let command: string[] = process?.command
      ?? toCommand(configured)
      ?? (fallback ? [fallback] : [])

    if (command.length === 0) {
      this.item.text = 'No Python interpreter'
      this.item.detail = undefined
      this.item.severity = vscode.LanguageStatusSeverity.Warning
    } else {
      this.item.text = process?.version ? `Python ${process.version}` : 'Python'
      this.item.detail = command.filter(arg => arg !== '-S').join(' ')
      this.item.severity = vscode.LanguageStatusSeverity.Information
    }

    // Selecting an interpreter has no effect if the project configures its own command,
    // whether that is in VSCode's settings or somewhere like `pyproject.toml`
    let overridden = Boolean(configured) || Boolean(process && fallback && process.command[0] !== fallback)
    this.item.command = overridden
      ? { title: 'Configure', command: 'workbench.action.openSettings', arguments: ['esbonio.sphinx.pythonCommand'] }
      : { title: 'Select Interpreter', command: Commands.PYTHON_SELECT_INTERPRETER }
  }

  /** Find the Sphinx process responsible for the given document */
  private findProcess(uri?: vscode.Uri): SphinxProcess | undefined {
    if (!uri) {
      return
    }

    let target = realPath(uri.fsPath)
    let best: SphinxProcess | undefined

    for (let process of this.processes.values()) {
      let scope = realPath(vscode.Uri.parse(process.scope).fsPath)
      let contains = target === scope || target.startsWith(scope.replace(/[\\/]?$/, path.sep))
      if (contains && process.scope.length > (best?.scope.length ?? 0)) {
        best = process
      }
    }

    return best
  }
}

/** The server resolves symlinks, so we have to do the same when comparing paths */
function realPath(value: string): string {
  try {
    return fs.realpathSync.native(value)
  } catch {
    return value
  }
}

/** Normalise the various forms of the `pythonCommand` setting */
function toCommand(value: any): string[] | undefined {
  if (!value) {
    return
  }

  if (typeof value === 'string') {
    return [value]
  }

  return Array.isArray(value) ? value : value.command
}
