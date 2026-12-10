// Local lint rules for motion (docs/Design-Regeln.md, "2 · Bewegung", table "Moment → Bewegung → Haptik").
// They run with `npx expo lint`, so every pull request checks them.

/** Name of a JSX element (`Modal`, `Animated.View` → `View`). */
function elementName(node) {
  const n = node.name;
  if (n.type === 'JSXIdentifier') return n.name;
  if (n.type === 'JSXMemberExpression') return n.property.name;
  return null;
}

/** `style={({ pressed }) => …}`: a press that only fades or recolours. */
const pressScale = {
  meta: {
    type: 'problem',
    docs: { description: 'Every tap answers with the same press (PressableScale), not with its own opacity or colour.' },
    schema: [],
  },
  create(context) {
    return {
      JSXAttribute(node) {
        if (node.name.name !== 'style' || node.value?.type !== 'JSXExpressionContainer') return;
        const fn = node.value.expression;
        if (fn.type !== 'ArrowFunctionExpression' && fn.type !== 'FunctionExpression') return;
        const param = fn.params[0];
        const usesPressed =
          param?.type === 'ObjectPattern' && param.properties.some((p) => p.key && p.key.name === 'pressed');
        if (usesPressed) {
          context.report({
            node,
            message:
              'Drücken einheitlich über PressableScale aus src/motion (gibt nach und wird etwas dunkler), nicht über eine eigene Style-Funktion mit `pressed`.',
          });
        }
      },
    };
  },
};

/** Android's own Modal animations ignore the app's curve. */
const noNativeModalAnimation = {
  meta: {
    type: 'problem',
    docs: { description: 'Modals move with the app curve: DialogCard, PageModal or SheetModal, never animationType.' },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (elementName(node) !== 'Modal' || node.name.type !== 'JSXIdentifier') return;
        const attr = node.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === 'animationType');
        const value = attr?.value?.type === 'Literal' ? attr.value.value : attr ? 'expression' : 'missing';
        if (value === 'none' || value === 'expression') return;
        context.report({
          node,
          message:
            'Kein Modal mit Android-Animation: Dialoge über DialogCard, ganze Seiten über PageModal, Sheets über SheetModal (alle auf der glide-Kurve); sonst animationType="none".',
        });
      },
    };
  },
};

module.exports = {
  meta: { name: 'instant-sticker-motion' },
  rules: {
    'press-scale': pressScale,
    'no-native-modal-animation': noNativeModalAnimation,
  },
};
