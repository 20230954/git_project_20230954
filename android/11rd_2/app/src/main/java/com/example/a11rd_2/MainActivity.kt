package com.example.a11rd_2

import android.os.Bundle
import android.view.View
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.Toast
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {

    // 변수 선언
    lateinit var btn1: ImageButton
    lateinit var btn2: ImageButton
    lateinit var btn3: ImageButton
    lateinit var btn4: ImageButton
    lateinit var imgShell: ImageView // 껍질이 얹어질 이미지뷰

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContentView(R.layout.activity_main)

        ViewCompat.setOnApplyWindowInsetsListener(findViewById(R.id.main)) { v, insets ->
            val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
            insets
        }

        // XML 아이디와 변수 연결
        btn1 = findViewById(R.id.btn1)
        btn2 = findViewById(R.id.btn2)
        btn3 = findViewById(R.id.btn3)
        btn4 = findViewById(R.id.btn4)
        imgShell = findViewById(R.id.imgShell)

        // 1번 버튼 클릭 시 -> 달팽이 몸체 위에 r1 사진이 겹쳐서 얹어짐
        btn1.setOnClickListener {
            imgShell.visibility = View.VISIBLE
            imgShell.setImageResource(R.drawable.r1)
            Toast.makeText(applicationContext, "1번 등껍질 장착!", Toast.LENGTH_SHORT).show()
        }

        // 2번 버튼 클릭 시 -> r2 사진이 겹쳐서 얹어짐
        btn2.setOnClickListener {
            imgShell.visibility = View.VISIBLE
            imgShell.setImageResource(R.drawable.r2)
            Toast.makeText(applicationContext, "2번 등껍질 장착!", Toast.LENGTH_SHORT).show()
        }

        // 3번 버튼 클릭 시 -> r3 사진이 겹쳐서 얹어짐
        btn3.setOnClickListener {
            imgShell.visibility = View.VISIBLE
            imgShell.setImageResource(R.drawable.r3)
            Toast.makeText(applicationContext, "3번 등껍질 장착!", Toast.LENGTH_SHORT).show()
        }

        // 4번 버튼 클릭 시 -> r4 사진이 겹쳐서 얹어짐
        btn4.setOnClickListener {
            imgShell.visibility = View.VISIBLE
            imgShell.setImageResource(R.drawable.r4)
            Toast.makeText(applicationContext, "4번 등껍질 장착!", Toast.LENGTH_SHORT).show()
        }
    }
}