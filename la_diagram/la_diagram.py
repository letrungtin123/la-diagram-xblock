import pkg_resources
from xblock.core import XBlock
from xblock.fields import Scope, String, Dict, Boolean
from xblock.fragment import Fragment
import json

class DiagramXBlock(XBlock):
    display_name = String(
        display_name="Display Name",
        help="The name students see.",
        default="Sơ đồ tương tác",
        scope=Scope.settings,
    )
    
    diagram_data = Dict(
        display_name="Diagram Data Configuration",
        help="JSON holding the nodes and edges.",
        default={
            "nodes": [],
            "edges": []
        },
        scope=Scope.settings,
    )

    completed = Boolean(
        default=False,
        scope=Scope.user_state,
    )

    has_score = True
    icon_class = 'problem'

    def resource_string(self, path):
        data = pkg_resources.resource_string(__name__, path)
        return data.decode("utf8")

    def student_view(self, context=None):
        html = f"""
        <div style="padding: 20px; text-align: center; background: #f0f0f0; border-radius: 8px;">
            <h3>{self.display_name}</h3>
            <p><i>⚠️ Sơ đồ tương tác được thiết kế để hiển thị độc quyền trên App React Frontend.</i></p>
            <p>Vui lòng xem trước trên hệ thống Frontend 5173.</p>
        </div>
        """
        return Fragment(html)

    def studio_view(self, context=None):
        html = self.resource_string("static/html/studio_view.html")
        data_json = json.dumps(self.diagram_data).replace("'", "&#39;")
        frag = Fragment(html.format(self=self, data_json=data_json))
        frag.add_javascript(self.resource_string("static/js/studio_view.js"))
        frag.add_css(self.resource_string("static/css/studio_view.css"))
        frag.initialize_js('DiagramStudioView')
        return frag

    @XBlock.json_handler
    def studio_submit(self, data, suffix=''):
        display_name = data.get('display_name')
        if display_name is not None:
             self.display_name = display_name
             
        diagram_data_json = data.get('diagram_data')
        if diagram_data_json is not None:
             try:
                 parsed_data = json.loads(diagram_data_json)
                 self.diagram_data = parsed_data
             except ValueError:
                 return {"result": "error", "message": "Sai định dạng JSON."}
             
        return {"result": "success"}

    def student_view_data(self, context=None):
        """
        Output cho API /api/courses/v1/blocks/ (React Frontend).
        Spread diagram_data trực tiếp ra root (giống crossword/sortable).
        """
        out_data = {
            "display_name": self.display_name,
            "completed": self.completed,
        }
        # Spread diagram_data (diagrams, start_diagram_id, etc.) vào root
        if self.diagram_data:
            out_data.update(self.diagram_data)
        return out_data

    @XBlock.json_handler
    def mark_completed(self, data, suffix=''):
        if not self.completed:
            self.completed = True
            self.runtime.publish(self, 'grade', {'value': 1.0, 'max_value': 1.0})
        return {"status": "success"}
