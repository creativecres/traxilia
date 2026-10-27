export interface Point {
    x: number;
    y: number;
}

export interface BBox {
    x: number;
    y: number;
    width: number;
    height: number;
}

export const getRectBBox = (attributes: any): BBox => ({
    x: attributes.x || 0,
    y: attributes.y || 0,
    width: attributes.width || 0,
    height: attributes.height || 0,
});

export const getCircleBBox = (attributes: any): BBox => ({
    x: (attributes.cx || 0) - (attributes.r || 0),
    y: (attributes.cy || 0) - (attributes.r || 0),
    width: (attributes.r || 0) * 2,
    height: (attributes.r || 0) * 2,
});

export const getNodeBBox = (node: any, nodes?: Record<string, any>): BBox => {
    let bbox: BBox = { x: 0, y: 0, width: 0, height: 0 };

    switch (node.type) {
        case 'rect':
        case 'text':
        case 'image':
            bbox = getRectBBox(node.attributes);
            break;
        case 'circle':
            bbox = getCircleBBox(node.attributes);
            break;
        case 'path':
            if (!node.pathData || node.pathData.length === 0) {
                bbox = { x: 0, y: 0, width: 0, height: 0 };
            } else {
                const pts = node.pathData.flatMap((s: any) => s.points);
                const xs = pts.map((p: any) => p.x);
                const ys = pts.map((p: any) => p.y);
                const minX = Math.min(...xs);
                const minY = Math.min(...ys);
                bbox = {
                    x: minX,
                    y: minY,
                    width: Math.max(...xs) - minX,
                    height: Math.max(...ys) - minY
                };
            }
            break;
        case 'group':
            if (!node.childIds || node.childIds.length === 0 || !nodes) {
                bbox = { x: 0, y: 0, width: 0, height: 0 };
            } else {
                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                let found = false;
                node.childIds.forEach((id: string) => {
                    const child = nodes[id];
                    if (child) {
                        const b = getNodeBBox(child, nodes);
                        if (b.width > 0 || b.height > 0) {
                            minX = Math.min(minX, b.x);
                            minY = Math.min(minY, b.y);
                            maxX = Math.max(maxX, b.x + b.width);
                            maxY = Math.max(maxY, b.y + b.height);
                            found = true;
                        }
                    }
                });
                bbox = found ? { x: minX, y: minY, width: maxX - minX, height: maxY - minY } : { x: 0, y: 0, width: 0, height: 0 };
            }
            break;
        default:
            bbox = { x: 0, y: 0, width: 0, height: 0 };
    }

    // Aplicar escala si existe
    const sx = node.attributes.scaleX ?? 1;
    const sy = node.attributes.scaleY ?? 1;
    if (sx !== 1 || sy !== 1) {
        const cx = bbox.x + bbox.width / 2;
        const cy = bbox.y + bbox.height / 2;
        bbox.width *= Math.abs(sx);
        bbox.height *= Math.abs(sy);
        bbox.x = cx - bbox.width / 2;
        bbox.y = cy - bbox.height / 2;
    }

    return bbox;
};
