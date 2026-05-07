function DiagramStudioView(runtime, element) {
    var $ = window.jQuery;
    
    var dataJsonStr = $(element).find('#diagram-data-json').val() || '{"nodes":[],"edges":[]}';
    var diagramData = { nodes: [], edges: [] };
    
    try {
        diagramData = JSON.parse(dataJsonStr);
    } catch(e) {
        console.error("Invalid JSON:", e);
    }

    var $nodesContainer = $(element).find('#nodes-container');
    var $edgesContainer = $(element).find('#edges-container');
    var nodeTemplate = $(element).find('#node-template').html();
    var edgeTemplate = $(element).find('#edge-template').html();

    function renderNode(node) {
        var $el = $(nodeTemplate);
        $el.find('.node-id').val(node.id || '');
        $el.find('.node-label').val(node.label || '');
        $el.find('.node-row').val(node.row || 1);
        $el.find('.node-col').val(node.col || 1);
        $el.find('.node-shape').val(node.shape || 'rect');
        $el.find('.node-target').val(node.target || '');
        
        $el.find('.remove-node-btn').on('click', function() {
            $el.remove();
            updatePreview();
        });
        $nodesContainer.append($el);
    }

    function renderEdge(edge) {
        var $el = $(edgeTemplate);
        $el.find('.edge-source').val(edge.source || '');
        $el.find('.edge-target').val(edge.target || '');
        $el.find('.edge-type').val(edge.type || 'solid');
        
        $el.find('.remove-edge-btn').on('click', function() {
            $el.remove();
            updatePreview();
        });
        $edgesContainer.append($el);
    }

    // Init data
    if (diagramData.nodes && diagramData.nodes.length > 0) {
        diagramData.nodes.forEach(renderNode);
    }
    if (diagramData.edges && diagramData.edges.length > 0) {
        diagramData.edges.forEach(renderEdge);
    }

    // Update Preview Logic
    function updatePreview() {
        var nodes = [];
        var maxRow = 1;
        var maxCol = 1;

        $nodesContainer.find('.node-item').each(function() {
            var $item = $(this);
            var row = parseInt($item.find('.node-row').val() || 1, 10);
            var col = parseInt($item.find('.node-col').val() || 1, 10);
            maxRow = Math.max(maxRow, row);
            maxCol = Math.max(maxCol, col);

            nodes.push({
                id: $item.find('.node-id').val().trim(),
                label: $item.find('.node-label').val().trim(),
                row: row,
                col: col,
                shape: $item.find('.node-shape').val(),
                target: $item.find('.node-target').val().trim()
            });
        });

        var edges = [];
        $edgesContainer.find('.edge-item').each(function() {
            var $item = $(this);
            edges.push({
                source: $item.find('.edge-source').val().trim(),
                target: $item.find('.edge-target').val().trim(),
                type: $item.find('.edge-type').val()
            });
        });

        var $previewContainer = $(element).find('#diagram-preview-container');
        // Clear old nodes
        $previewContainer.find('.preview-node').remove();

        $previewContainer.css({
            'grid-template-rows': 'repeat(' + maxRow + ', minmax(80px, auto))',
            'grid-template-columns': 'repeat(' + maxCol + ', minmax(120px, 1fr))'
        });

        var nodeElements = {};
        nodes.forEach(function(node) {
            if (!node.id) return;
            var $n = $('<div>')
                .addClass('preview-node shape-' + node.shape)
                .css({
                    'grid-row': node.row,
                    'grid-column': node.col
                })
                .attr('title', node.target ? 'Sub-diagram: ' + node.target : '')
                .html('<span>' + (node.label || node.id) + '</span>');
            
            $n.on('click', function() {
                if (node.target) alert('Preview: Chuyển cảnh đến ' + node.target);
                else alert('Preview: Clicked ' + node.label);
            });

            $previewContainer.append($n);
            nodeElements[node.id] = $n;
        });

        // Delay to allow DOM update then draw SVG edges
        setTimeout(function() {
            var $svgGroup = $(element).find('#preview-edges-group');
            $svgGroup.empty();
            var containerOffset = $previewContainer.offset();

            edges.forEach(function(edge) {
                var $source = nodeElements[edge.source];
                var $target = nodeElements[edge.target];
                if ($source && $target) {
                    var sPos = $source.offset();
                    var tPos = $target.offset();
                    
                    var x1 = sPos.left + $source.outerWidth() / 2 - containerOffset.left;
                    var y1 = sPos.top + $source.outerHeight() / 2 - containerOffset.top;
                    var x2 = tPos.left + $target.outerWidth() / 2 - containerOffset.left;
                    var y2 = tPos.top + $target.outerHeight() / 2 - containerOffset.top;

                    var dx = x2 - x1;
                    var dy = y2 - y1;
                    var curvature = 0.5;
                    var hx1 = x1 + dx * curvature;
                    var hy1 = y1;
                    var hx2 = x2 - dx * curvature;
                    var hy2 = y2;
                    
                    if (Math.abs(dy) > Math.abs(dx)) {
                        hx1 = x1;
                        hy1 = y1 + dy * curvature;
                        hx2 = x2;
                        hy2 = y2 - dy * curvature;
                    }

                    var d = `M ${x1} ${y1} C ${hx1} ${hy1}, ${hx2} ${hy2}, ${x2} ${y2}`;
                    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                    path.setAttribute('d', d);
                    path.setAttribute('fill', 'none');
                    path.setAttribute('stroke', '#666');
                    path.setAttribute('stroke-width', '2');
                    if (edge.type === 'dashed') {
                        path.setAttribute('stroke-dasharray', '5,5');
                        path.setAttribute('marker-end', 'url(#preview-arrowhead-dashed)');
                    } else {
                        path.setAttribute('marker-end', 'url(#preview-arrowhead)');
                    }
                    $svgGroup.append(path);
                }
            });
        }, 50);
    }

    // Bind Add buttons
    $(element).find('#add-node-btn').on('click', function(e) {
        e.preventDefault();
        renderNode({
            id: 'shape' + ($nodesContainer.find('.node-item').length + 1)
        });
        updatePreview();
    });
    
    $(element).find('#add-edge-btn').on('click', function(e) {
        e.preventDefault();
        renderEdge({});
        updatePreview();
    });

    $(element).on('input change', '.input-trigger-update', function() {
        updatePreview();
    });

    // Initial preview
    updatePreview();

    $(element).find('#cancel-diagram-btn').on('click', function(e) {
        e.preventDefault();
        runtime.notify('cancel', {});
    });

    // Save button
    $(element).find('#save-diagram-btn').on('click', function(e) {
        e.preventDefault();
        
        var displayName = $(element).find('#diagram-display-name').val();
        
        var nodes = [];
        $nodesContainer.find('.node-item').each(function() {
            var $item = $(this);
            nodes.push({
                id: $item.find('.node-id').val().trim(),
                label: $item.find('.node-label').val().trim(),
                row: parseInt($item.find('.node-row').val() || 1, 10),
                col: parseInt($item.find('.node-col').val() || 1, 10),
                shape: $item.find('.node-shape').val(),
                target: $item.find('.node-target').val().trim()
            });
        });
        
        var edges = [];
        $edgesContainer.find('.edge-item').each(function() {
            var $item = $(this);
            edges.push({
                source: $item.find('.edge-source').val().trim(),
                target: $item.find('.edge-target').val().trim(),
                type: $item.find('.edge-type').val()
            });
        });

        var finalData = {
            nodes: nodes,
            edges: edges
        };

        var handlerUrl = runtime.handlerUrl(element, 'studio_submit');
        $.ajax({
            type: "POST",
            url: handlerUrl,
            data: JSON.stringify({
                display_name: displayName,
                diagram_data: JSON.stringify(finalData)
            }),
            contentType: "application/json",
            success: function(response) {
                if(response.result === 'success') {
                    runtime.notify('save', {state: 'end'});
                } else {
                    alert("Lỗi: " + response.message);
                }
            }
        });
    });
}
