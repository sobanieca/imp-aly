import { textField } from 'imp/std/inputs'

export const keyField = ({ editing }) =>
  textField({
    field: 'key',
    secret: true,
    label: 'Key',
    type: 'password',
    autocomplete: 'off',
    required: !editing,
    placeholder: editing ? '********' : undefined,
    help: editing
      ? 'A key is saved. Type a new key to change it, or leave the field empty to keep it.'
      : 'The key of the server, from ~/.secret/imp-aly-key on the server. This browser keeps it, and no script can read it back.',
  })
