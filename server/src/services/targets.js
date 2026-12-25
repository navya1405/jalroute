// Shared by incidents and risks: both ask "what if this node or pipe failed?".

export function nameTarget(targetType, target, nodes) {
  if (targetType === 'node') return target.name;
  const nameOf = (id) => nodes.find((node) => String(node._id) === String(id))?.name;
  return `${nameOf(target.from)} - ${nameOf(target.to)}`;
}

// A copy with one item failed, so the effect is known without writing anything.
export function withFailed(items, targetId) {
  return items.map((item) =>
    String(item._id) === String(targetId) ? { ...item, status: 'failed' } : item,
  );
}
