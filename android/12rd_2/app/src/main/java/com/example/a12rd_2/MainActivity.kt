package com.example.a12rd_2

import android.os.Bundle
import android.widget.ImageView
import android.widget.Toast
import android.widget.ToggleButton
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {

    lateinit var ivBackground: ImageView
    lateinit var ivLight1: ImageView
    lateinit var ivLight2: ImageView    
    lateinit var ivLight3: ImageView
    lateinit var toggleButton: ToggleButton

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContentView(R.layout.activity_main)

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main)) { v, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }

        // 뷰 연결
        ivBackground = findViewById(R.id.ivBackground)
        ivLight1 = findViewById(R.id.ivLight1)
        ivLight2 = findViewById(R.id.ivLight2)
        ivLight3 = findViewById(R.id.ivLight3)
        toggleButton = findViewById(R.id.toggleButton)

        // 토글 버튼 상태 변화 이벤트 처리
        toggleButton.setOnCheckedChangeListener { _, isChecked ->
            if (isChecked) {
                // ON 상태: 밝은 배경 + 3개 조명 켜짐 이미지 + 켜진 스위치
                ivBackground.setImageResource(R.drawable.bg2)
                ivLight1.setImageResource(R.drawable.light21) // 켜진 조명 이미지
                ivLight2.setImageResource(R.drawable.light21)
                ivLight3.setImageResource(R.drawable.light21)
                toggleButton.setBackgroundResource(R.drawable.on)
                Toast.makeText(applicationContext, "YES 상태입니다.", Toast.LENGTH_SHORT).show()
            } else {
                // OFF 상태: 어두운 배경 + 3개 조명 꺼짐 이미지 + 꺼진 스위치
                ivBackground.setImageResource(R.drawable.bg1)
                ivLight1.setImageResource(R.drawable.light11) // 꺼진 조명 이미지
                ivLight2.setImageResource(R.drawable.light11)
                ivLight3.setImageResource(R.drawable.light11)
                toggleButton.setBackgroundResource(R.drawable.off)
                Toast.makeText(applicationContext, "NO 상태입니다.", Toast.LENGTH_SHORT).show()
            }
        }
    }
}