#!/usr/bin/env python3
"""
3D OBJ Model Analyzer for Marketplace Quality Assessment
Analyzes geometry, textures, and provides industry standard compliance checks
"""

import os
import sys
import math
from pathlib import Path
from collections import defaultdict, Counter
import json
from PIL import Image
import numpy as np

class OBJAnalyzer:
    def __init__(self, obj_path):
        self.obj_path = Path(obj_path)
        self.model_dir = self.obj_path.parent
        self.vertices = []
        self.faces = []
        self.normals = []
        self.uvs = []
        self.materials = {}
        self.texture_files = []
        self.analysis_results = {}

    def parse_obj_file(self):
        """Parse OBJ file and extract geometry data"""
        try:
            with open(self.obj_path, 'r') as file:
                current_material = None
                face_materials = []

                for line_num, line in enumerate(file, 1):
                    line = line.strip()
                    if not line or line.startswith('#'):
                        continue

                    parts = line.split()
                    if not parts:
                        continue

                    # Parse vertices
                    if parts[0] == 'v':
                        try:
                            vertex = [float(parts[1]), float(parts[2]), float(parts[3])]
                            self.vertices.append(vertex)
                        except (ValueError, IndexError):
                            print(f"Warning: Invalid vertex at line {line_num}")

                    # Parse texture coordinates
                    elif parts[0] == 'vt':
                        try:
                            uv = [float(parts[1]), float(parts[2])]
                            self.uvs.append(uv)
                        except (ValueError, IndexError):
                            print(f"Warning: Invalid UV at line {line_num}")

                    # Parse normals
                    elif parts[0] == 'vn':
                        try:
                            normal = [float(parts[1]), float(parts[2]), float(parts[3])]
                            self.normals.append(normal)
                        except (ValueError, IndexError):
                            print(f"Warning: Invalid normal at line {line_num}")

                    # Parse faces
                    elif parts[0] == 'f':
                        face_vertices = []
                        face_uvs = []
                        face_normals = []

                        for vertex_data in parts[1:]:
                            vertex_parts = vertex_data.split('/')
                            try:
                                # Vertex index (required)
                                v_idx = int(vertex_parts[0]) - 1  # OBJ uses 1-based indexing
                                face_vertices.append(v_idx)

                                # UV index (optional)
                                if len(vertex_parts) > 1 and vertex_parts[1]:
                                    uv_idx = int(vertex_parts[1]) - 1
                                    face_uvs.append(uv_idx)

                                # Normal index (optional)
                                if len(vertex_parts) > 2 and vertex_parts[2]:
                                    n_idx = int(vertex_parts[2]) - 1
                                    face_normals.append(n_idx)

                            except (ValueError, IndexError):
                                print(f"Warning: Invalid face data at line {line_num}")

                        if len(face_vertices) >= 3:
                            face = {
                                'vertices': face_vertices,
                                'uvs': face_uvs if face_uvs else None,
                                'normals': face_normals if face_normals else None,
                                'material': current_material
                            }
                            self.faces.append(face)

                    # Material usage
                    elif parts[0] == 'usemtl':
                        current_material = parts[1] if len(parts) > 1 else None

                    # Material library
                    elif parts[0] == 'mtllib':
                        mtl_file = parts[1] if len(parts) > 1 else None
                        if mtl_file:
                            self.parse_mtl_file(self.model_dir / mtl_file)

        except FileNotFoundError:
            raise FileNotFoundError(f"OBJ file not found: {self.obj_path}")
        except Exception as e:
            raise Exception(f"Error parsing OBJ file: {str(e)}")

    def parse_mtl_file(self, mtl_path):
        """Parse MTL file for material and texture information"""
        try:
            with open(mtl_path, 'r') as file:
                current_material = None

                for line in file:
                    line = line.strip()
                    if not line or line.startswith('#'):
                        continue

                    parts = line.split()
                    if not parts:
                        continue

                    # New material
                    if parts[0] == 'newmtl':
                        current_material = parts[1] if len(parts) > 1 else None
                        if current_material:
                            self.materials[current_material] = {}

                    # Texture maps
                    elif current_material and parts[0] in ['map_Kd', 'map_Ka', 'map_Ks', 'map_Bump', 'map_bump', 'norm']:
                        if len(parts) > 1:
                            texture_file = parts[-1]  # Last part is usually the filename
                            texture_path = self.model_dir / texture_file
                            if texture_path.exists():
                                self.texture_files.append(texture_path)
                                self.materials[current_material][parts[0]] = str(texture_path)

        except FileNotFoundError:
            print(f"Warning: MTL file not found: {mtl_path}")
        except Exception as e:
            print(f"Warning: Error parsing MTL file: {str(e)}")

    def analyze_geometry(self):
        """Analyze geometric properties"""
        if not self.vertices or not self.faces:
            return {"error": "No geometry data found"}

        vertex_count = len(self.vertices)
        face_count = len(self.faces)

        # Count triangles and quads
        triangles = sum(1 for face in self.faces if len(face['vertices']) == 3)
        quads = sum(1 for face in self.faces if len(face['vertices']) == 4)
        ngons = sum(1 for face in self.faces if len(face['vertices']) > 4)

        # Calculate bounding box
        if self.vertices:
            vertices_array = np.array(self.vertices)
            bbox_min = vertices_array.min(axis=0)
            bbox_max = vertices_array.max(axis=0)
            bbox_size = bbox_max - bbox_min
            model_scale = np.linalg.norm(bbox_size)
        else:
            bbox_min = bbox_max = bbox_size = [0, 0, 0]
            model_scale = 0

        # Check for duplicate vertices
        vertex_set = set()
        duplicate_vertices = 0
        for vertex in self.vertices:
            vertex_tuple = tuple(round(coord, 6) for coord in vertex)
            if vertex_tuple in vertex_set:
                duplicate_vertices += 1
            else:
                vertex_set.add(vertex_tuple)

        # UV mapping analysis
        uv_mapped_faces = sum(1 for face in self.faces if face['uvs'])
        uv_coverage = (uv_mapped_faces / face_count * 100) if face_count > 0 else 0

        return {
            "vertex_count": vertex_count,
            "face_count": face_count,
            "triangle_count": triangles,
            "quad_count": quads,
            "ngon_count": ngons,
            "duplicate_vertices": duplicate_vertices,
            "bounding_box": {
                "min": bbox_min.tolist() if hasattr(bbox_min, 'tolist') else list(bbox_min),
                "max": bbox_max.tolist() if hasattr(bbox_max, 'tolist') else list(bbox_max),
                "size": bbox_size.tolist() if hasattr(bbox_size, 'tolist') else list(bbox_size)
            },
            "model_scale": float(model_scale),
            "uv_coverage_percent": round(uv_coverage, 2),
            "has_normals": len(self.normals) > 0,
            "normal_count": len(self.normals)
        }

    def analyze_textures(self):
        """Analyze texture properties"""
        texture_analysis = {
            "texture_count": len(self.texture_files),
            "textures": [],
            "total_memory_mb": 0
        }

        for texture_path in self.texture_files:
            try:
                with Image.open(texture_path) as img:
                    width, height = img.size
                    format_type = img.format
                    mode = img.mode

                    # Estimate memory usage (rough calculation)
                    if mode == 'RGB':
                        channels = 3
                    elif mode == 'RGBA':
                        channels = 4
                    elif mode == 'L':
                        channels = 1
                    else:
                        channels = 3  # default

                    memory_mb = (width * height * channels) / (1024 * 1024)
                    texture_analysis["total_memory_mb"] += memory_mb

                    # Check if power of 2
                    is_power_of_2 = (width & (width - 1)) == 0 and (height & (height - 1)) == 0

                    texture_info = {
                        "filename": texture_path.name,
                        "resolution": f"{width}x{height}",
                        "width": width,
                        "height": height,
                        "format": format_type,
                        "mode": mode,
                        "is_power_of_2": is_power_of_2,
                        "memory_mb": round(memory_mb, 2),
                        "aspect_ratio": round(width / height, 2) if height > 0 else 0
                    }
                    texture_analysis["textures"].append(texture_info)

            except Exception as e:
                texture_analysis["textures"].append({
                    "filename": texture_path.name,
                    "error": f"Could not analyze: {str(e)}"
                })

        texture_analysis["total_memory_mb"] = round(texture_analysis["total_memory_mb"], 2)
        return texture_analysis

    def get_file_info(self):
        """Get basic file information"""
        file_size = self.obj_path.stat().st_size
        return {
            "filename": self.obj_path.name,
            "file_size_bytes": file_size,
            "file_size_mb": round(file_size / (1024 * 1024), 2),
            "material_count": len(self.materials)
        }

    def assess_quality(self, geometry, textures, file_info):
        """Assess model quality based on industry standards"""
        issues = []
        warnings = []
        scores = {}

        # Geometry assessment
        if geometry.get("vertex_count", 0) == 0:
            issues.append("No vertices found")
        elif geometry["vertex_count"] > 100000:
            warnings.append(f"High vertex count: {geometry['vertex_count']} (consider optimization)")

        if geometry.get("face_count", 0) == 0:
            issues.append("No faces found")

        if geometry.get("duplicate_vertices", 0) > 0:
            warnings.append(f"Found {geometry['duplicate_vertices']} duplicate vertices")

        if geometry.get("ngon_count", 0) > 0:
            warnings.append(f"Found {geometry['ngon_count']} n-gons (faces with >4 vertices)")

        if geometry.get("uv_coverage_percent", 0) < 90:
            warnings.append(f"Low UV coverage: {geometry.get('uv_coverage_percent', 0)}%")

        # Texture assessment
        for texture in textures.get("textures", []):
            if not texture.get("is_power_of_2", True):
                warnings.append(f"Non-power-of-2 texture: {texture.get('filename', 'unknown')}")

            if texture.get("width", 0) > 4096 or texture.get("height", 0) > 4096:
                warnings.append(f"High resolution texture: {texture.get('filename', 'unknown')} ({texture.get('resolution', 'unknown')})")

        if textures.get("total_memory_mb", 0) > 100:
            warnings.append(f"High total texture memory: {textures['total_memory_mb']} MB")

        # File size assessment
        if file_info.get("file_size_mb", 0) > 50:
            warnings.append(f"Large file size: {file_info['file_size_mb']} MB")

        # Calculate quality scores (simplified)
        geometry_score = max(0, 100 - len(issues) * 30 - len([w for w in warnings if "vertex" in w or "face" in w]) * 10)
        texture_score = max(0, 100 - len([w for w in warnings if "texture" in w or "resolution" in w]) * 15)
        optimization_score = max(0, 100 - len([w for w in warnings if "High" in w or "Large" in w]) * 20)

        overall_score = (geometry_score + texture_score + optimization_score) / 3

        # Industry standard categories
        if overall_score >= 90:
            quality_tier = "Premium"
        elif overall_score >= 75:
            quality_tier = "Good"
        elif overall_score >= 60:
            quality_tier = "Acceptable"
        else:
            quality_tier = "Needs Improvement"

        return {
            "overall_score": round(overall_score, 1),
            "quality_tier": quality_tier,
            "scores": {
                "geometry": round(geometry_score, 1),
                "textures": round(texture_score, 1),
                "optimization": round(optimization_score, 1)
            },
            "issues": issues,
            "warnings": warnings,
            "recommendations": self.generate_recommendations(issues, warnings)
        }

    def generate_recommendations(self, issues, warnings):
        """Generate improvement recommendations"""
        recommendations = []

        if any("duplicate" in w for w in warnings):
            recommendations.append("Remove duplicate vertices to optimize geometry")

        if any("n-gon" in w for w in warnings):
            recommendations.append("Convert n-gons to triangles or quads for better compatibility")

        if any("UV coverage" in w for w in warnings):
            recommendations.append("Improve UV mapping coverage for better texture display")

        if any("Non-power-of-2" in w for w in warnings):
            recommendations.append("Use power-of-2 texture dimensions (256, 512, 1024, 2048, 4096)")

        if any("High resolution" in w for w in warnings):
            recommendations.append("Consider reducing texture resolution for web/mobile use")

        if any("High vertex count" in w for w in warnings):
            recommendations.append("Create LOD (Level of Detail) versions for different use cases")

        return recommendations

    def analyze(self):
        """Run complete analysis"""
        print(f"Analyzing OBJ file: {self.obj_path}")

        # Parse the OBJ file
        self.parse_obj_file()

        # Run analyses
        geometry = self.analyze_geometry()
        textures = self.analyze_textures()
        file_info = self.get_file_info()
        quality = self.assess_quality(geometry, textures, file_info)

        # Compile results
        self.analysis_results = {
            "file_info": file_info,
            "geometry": geometry,
            "textures": textures,
            "quality_assessment": quality,
            "timestamp": str(Path(__file__).stat().st_mtime)
        }

        return self.analysis_results

    def print_report(self):
        """Print a formatted analysis report"""
        if not self.analysis_results:
            print("No analysis results available. Run analyze() first.")
            return

        results = self.analysis_results

        print("\n" + "="*60)
        print("3D MODEL ANALYSIS REPORT")
        print("="*60)

        # File Info
        print(f"\nFILE INFORMATION:")
        print(f"  Filename: {results['file_info']['filename']}")
        print(f"  File Size: {results['file_info']['file_size_mb']} MB")
        print(f"  Materials: {results['file_info']['material_count']}")

        # Geometry
        print(f"\nGEOMETRY:")
        geom = results['geometry']
        print(f"  Vertices: {geom.get('vertex_count', 0):,}")
        print(f"  Faces: {geom.get('face_count', 0):,}")
        print(f"    - Triangles: {geom.get('triangle_count', 0):,}")
        print(f"    - Quads: {geom.get('quad_count', 0):,}")
        print(f"    - N-gons: {geom.get('ngon_count', 0):,}")
        print(f"  UV Coverage: {geom.get('uv_coverage_percent', 0)}%")
        print(f"  Has Normals: {geom.get('has_normals', False)}")
        print(f"  Duplicate Vertices: {geom.get('duplicate_vertices', 0)}")

        # Textures
        print(f"\nTEXTURES:")
        tex = results['textures']
        print(f"  Texture Count: {tex['texture_count']}")
        print(f"  Total Memory: {tex['total_memory_mb']} MB")

        for texture in tex['textures']:
            if 'error' not in texture:
                print(f"    - {texture['filename']}: {texture['resolution']} ({texture['format']}) - {texture['memory_mb']} MB")
            else:
                print(f"    - {texture['filename']}: {texture['error']}")

        # Quality Assessment
        print(f"\nQUALITY ASSESSMENT:")
        qual = results['quality_assessment']
        print(f"  Overall Score: {qual['overall_score']}/100")
        print(f"  Quality Tier: {qual['quality_tier']}")
        print(f"  Geometry Score: {qual['scores']['geometry']}/100")
        print(f"  Texture Score: {qual['scores']['textures']}/100")
        print(f"  Optimization Score: {qual['scores']['optimization']}/100")

        if qual['issues']:
            print(f"\n  CRITICAL ISSUES:")
            for issue in qual['issues']:
                print(f"    ❌ {issue}")

        if qual['warnings']:
            print(f"\n  WARNINGS:")
            for warning in qual['warnings']:
                print(f"    ⚠️  {warning}")

        if qual['recommendations']:
            print(f"\n  RECOMMENDATIONS:")
            for rec in qual['recommendations']:
                print(f"    💡 {rec}")

        print("\n" + "="*60)


def main():
    if len(sys.argv) != 2:
        print("Usage: python obj_analyzer.py <path_to_obj_file>")
        sys.exit(1)

    obj_file = sys.argv[1]

    if not os.path.exists(obj_file):
        print(f"Error: File '{obj_file}' not found.")
        sys.exit(1)

    try:
        analyzer = OBJAnalyzer(obj_file)
        results = analyzer.analyze()
        analyzer.print_report()

        # Optionally save results to JSON
        output_file = Path(obj_file).with_suffix('.analysis.json')
        with open(output_file, 'w') as f:
            json.dump(results, f, indent=2)
        print(f"\nDetailed results saved to: {output_file}")

    except Exception as e:
        print(f"Error analyzing model: {str(e)}")
        sys.exit(1)


if __name__ == "__main__":
    main()