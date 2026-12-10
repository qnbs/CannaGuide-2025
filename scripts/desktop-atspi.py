#!/usr/bin/env python3
"""AT-SPI probe for the native updater qualification (GH #987 / #995).

  desktop-atspi.py apps
  desktop-atspi.py dump  <app-regex> [max-nodes]
  desktop-atspi.py texts <app-regex>
  desktop-atspi.py find  <app-regex> <role-regex> <name-regex> [any]
  desktop-atspi.py act   <app-regex> <role-regex> <name-regex> [any]

Every command prints one JSON document on stdout. Exit 0 means the command ran; `found` and
`acted` carry the result. `act` runs action 0 of the first match that is on screen; with `any`
a match below the fold counts too and is scrolled to first. Needs python3-gi and
gir1.2-atspi-2.0, nothing else.
"""
import json
import re
import sys

import gi

gi.require_version('Atspi', '2.0')
from gi.repository import Atspi  # noqa: E402

MAX_DEPTH = 60
DEFAULT_NODES = 6000


def safe(call, default=''):
    """A node can vanish while it is read: an unreadable value is the default."""
    try:
        value = call()
        return default if value is None else value
    except Exception:
        return default


def children(node):
    for index in range(safe(node.get_child_count, 0)):
        child = safe(lambda: node.get_child_at_index(index), None)
        if child is not None:
            yield child


def text_of(node):
    """Paragraph text lives in the Text interface, not in the accessible name."""
    if not safe(node.get_text_iface, None):
        return ''
    count = safe(lambda: Atspi.Text.get_character_count(node), 0)
    return safe(lambda: Atspi.Text.get_text(node, 0, min(count, 400)), '') if count else ''


def describe(node):
    states = safe(node.get_state_set, None)
    has_actions = safe(node.get_action_iface, None)
    return {
        'role': safe(node.get_role_name),
        'name': safe(node.get_name),
        'showing': bool(states and states.contains(Atspi.StateType.SHOWING)),
        'actions': safe(node.get_n_actions, 0) if has_actions else 0,
        'text': text_of(node),
    }


def walk(node, budget, depth=0):
    if budget[0] <= 0 or depth > MAX_DEPTH:
        return
    budget[0] -= 1
    yield depth, node
    for child in children(node):
        yield from walk(child, budget, depth + 1)


def applications():
    return [(safe(app.get_name), app) for app in children(Atspi.get_desktop(0))]


def find_app(pattern):
    regex = re.compile(pattern, re.I)
    return next(((name, app) for name, app in applications() if regex.search(name)), (None, None))


def cmd_apps(_args):
    return [name for name, _ in applications()]


def cmd_dump(app_name, app, args):
    budget = [int(args[0]) if args else DEFAULT_NODES]
    return {'app': app_name, 'nodes': [dict(depth=d, **describe(n)) for d, n in walk(app, budget)]}


def cmd_texts(app_name, app, _args):
    rows = [describe(node) for _, node in walk(app, [DEFAULT_NODES])]
    shown = [row['name'] or row['text'] for row in rows if row['showing'] and (row['name'] or row['text'])]
    return {'app': app_name, 'texts': shown}


def on_screen_match(row, role, name, anywhere):
    return (row['showing'] or anywhere) and bool(role.search(row['role'])) and bool(name.search(row['name']))


def perform(node, row, anywhere):
    """Action 0 of the node; a node below the fold is scrolled to first."""
    if anywhere:
        safe(lambda: Atspi.Component.scroll_to(node, Atspi.ScrollType.ANYWHERE), False)
    return row['actions'] > 0 and bool(safe(lambda: node.do_action(0), False))


def cmd_find_or_act(command, app_name, app, args):
    role, name = re.compile(args[0], re.I), re.compile(args[1], re.I)
    anywhere = len(args) > 2 and args[2] == 'any'
    for _, node in walk(app, [DEFAULT_NODES]):
        row = describe(node)
        if on_screen_match(row, role, name, anywhere):
            acted = command == 'act' and perform(node, row, anywhere)
            return {'app': app_name, 'found': True, 'acted': acted, 'node': row}
    return {'app': app_name, 'found': False, 'acted': False}


def main(argv):
    command = argv[1] if len(argv) > 1 else ''
    if command == 'apps':
        print(json.dumps(cmd_apps(argv[2:])))
        return 0
    needed = {'dump': 3, 'texts': 3, 'find': 5, 'act': 5}.get(command)
    if needed is None or len(argv) < needed:
        print('usage: desktop-atspi.py apps|dump|texts|find|act <app-regex> ...', file=sys.stderr)
        return 2
    app_name, app = find_app(argv[2])
    if app is None:
        print(json.dumps({'app': None, 'found': False, 'acted': False}))
        return 0
    args = argv[3:]
    if command == 'dump':
        result = cmd_dump(app_name, app, args)
    elif command == 'texts':
        result = cmd_texts(app_name, app, args)
    else:
        result = cmd_find_or_act(command, app_name, app, args)
    print(json.dumps(result))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
