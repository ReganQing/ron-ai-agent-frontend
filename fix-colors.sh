#!/bin/bash

# 批量替换旧的secondary色系为新的gray色系
# 使用方法: bash fix-colors.sh

echo "开始批量替换颜色系统..."

# 定义颜色映射
declare -A color_map=(
    ["bg-secondary-900"]="bg-gray-950"
    ["bg-secondary-800"]="bg-gray-900"
    ["bg-secondary-700"]="bg-gray-800"
    ["bg-secondary-600"]="bg-gray-700"
    ["bg-secondary-500"]="bg-gray-600"
    ["text-secondary-100"]="text-gray-100"
    ["text-secondary-200"]="text-gray-200"
    ["text-secondary-300"]="text-gray-300"
    ["text-secondary-400"]="text-gray-400"
    ["text-secondary-500"]="text-gray-500"
    ["text-secondary-600"]="text-gray-600"
    ["text-secondary-700"]="text-gray-700"
    ["border-secondary-700"]="border-gray-800"
    ["border-secondary-600"]="border-gray-700"
    ["from-accent-400"]="from-primary-400"
    ["to-accent-400"]="to-primary-600"
    ["to-accent-500"]="to-primary-700"
    ["shadow-neon"]="shadow-md"
    ["shadow-neon-pink"]="shadow-lg"
    ["shadow-neon-green"]="shadow-lg"
)

# 查找所有Vue、TS、CSS文件
files=$(find src -type f \( -name "*.vue" -o -name "*.ts" -o -name "*.css" \))

# 替换每个文件
for old_color in "${!color_map[@]}"; do
    new_color="${color_map[$old_color]}"
    echo "替换 $old_color -> $new_color"

    for file in $files; do
        # 使用sed进行替换
        sed -i "s/$old_color/$new_color/g" "$file"
    done
done

echo "✅ 批量替换完成！"
echo ""
echo "替换统计："
for old_color in "${!color_map[@]}"; do
    count=$(grep -r "$old_color" src/ --include="*.vue" --include="*.ts" --include="*.css" 2>/dev/null | wc -l)
    if [ $count -gt 0 ]; then
        echo "  $old_color: $count 处未替换"
    fi
done

echo ""
echo "完成！请检查并测试应用。"
