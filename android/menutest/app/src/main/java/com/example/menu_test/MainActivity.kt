package com.example.menu_test

import android.os.Bundle
import android.view.Menu
import android.view.MenuInflater
import android.view.MenuItem
import android.view.View
import android.widget.Button
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import kotlin.random.Random

class MainActivity : AppCompatActivity(), View.OnClickListener {
    private lateinit var imageA: ImageView
    private lateinit var imageB: ImageView
    private lateinit var imageOperator: ImageView
    private lateinit var imageResultTensOrSign: ImageView
    private lateinit var imageResultOnes: ImageView
    private lateinit var answerButtons: List<ImageButton>
    private lateinit var btnReset: Button

    private val numberImages = intArrayOf(
        R.drawable.num0, R.drawable.num1, R.drawable.num2, R.drawable.num3,
        R.drawable.num4, R.drawable.num5, R.drawable.num6, R.drawable.num7,
        R.drawable.num8, R.drawable.num9
    )
    private val buttonImages = intArrayOf(
        R.drawable.btn0, R.drawable.btn1, R.drawable.btn2, R.drawable.btn3,
        R.drawable.btn4, R.drawable.btn5, R.drawable.btn6, R.drawable.btn7,
        R.drawable.btn8, R.drawable.btn9
    )
    private val operatorImages = mapOf(
        "+" to R.drawable.op1,
        "-" to R.drawable.op2,
        "*" to R.drawable.op3,
        "%" to R.drawable.op4
    )

    private var currentOperator = "+"
    private var correctAnswerButton = 0

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        imageA = findViewById(R.id.imageViewA)
        imageB = findViewById(R.id.imageViewB)
        imageOperator = findViewById(R.id.imageViewOp)
        imageResultTensOrSign = findViewById(R.id.imageViewResult0)
        imageResultOnes = findViewById(R.id.imageViewResult)
        answerButtons = listOf(
            findViewById(R.id.buttonChoice1),
            findViewById(R.id.buttonChoice2),
            findViewById(R.id.buttonChoice3)
        )
        answerButtons.forEach { it.setOnClickListener(this) }

        // RESET 버튼 연결 및 초기화 기능 구현
        btnReset = findViewById(R.id.btnReset)
        btnReset.setOnClickListener {
            createQuestion(currentOperator)
            Toast.makeText(this, "문제가 초기화되었습니다.", Toast.LENGTH_SHORT).show()
        }

        createQuestion("+")
    }

    override fun onCreateOptionsMenu(menu: Menu?): Boolean {
        val inflater: MenuInflater = menuInflater
        inflater.inflate(R.menu.menu, menu)
        return true
    }

    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        val selectedOperator = when (item.itemId) {
            R.id.item01 -> "+"
            R.id.item02 -> "-"
            R.id.item03 -> "*"
            R.id.item04 -> "%"
            else -> return super.onOptionsItemSelected(item)
        }
        createQuestion(selectedOperator)
        return true
    }

    private fun createQuestion(operator: String) {
        currentOperator = operator
        val first = Random.nextInt(0, 10)
        var hiddenNumber = Random.nextInt(0, 10)
        var leftNumber = first
        if (operator == "%") {
            if (leftNumber == 0) leftNumber = 1
            if (hiddenNumber == 0) hiddenNumber = 1
            if (leftNumber < hiddenNumber) {
                val swap = leftNumber
                leftNumber = hiddenNumber
                hiddenNumber = swap
            }
        }

        val result = when (operator) {
            "+" -> leftNumber + hiddenNumber
            "-" -> leftNumber - hiddenNumber
            "*" -> leftNumber * hiddenNumber
            else -> leftNumber % hiddenNumber
        }

        imageA.setImageResource(numberImages[leftNumber])
        imageOperator.setImageResource(operatorImages.getValue(operator))
        imageB.setImageResource(R.drawable.op6)
        imageResultOnes.setImageResource(numberImages[kotlin.math.abs(result) % 10])
        when {
            result < 0 -> {
                imageResultTensOrSign.setImageResource(R.drawable.op2)
                imageResultTensOrSign.visibility = View.VISIBLE
            }
            result >= 10 -> {
                imageResultTensOrSign.setImageResource(numberImages[result / 10])
                imageResultTensOrSign.visibility = View.VISIBLE
            }
            else -> imageResultTensOrSign.visibility = View.GONE
        }

        val answerChoices = (listOf(hiddenNumber) +
                (0..9).filter { it != hiddenNumber }.shuffled().take(2)).shuffled()
        correctAnswerButton = answerChoices.indexOf(hiddenNumber)
        answerButtons.forEachIndexed { index, button ->
            button.setBackgroundResource(buttonImages[answerChoices[index]])
        }
    }

    override fun onClick(view: View) {
        val selectedIndex = answerButtons.indexOfFirst { it.id == view.id }
        if (selectedIndex == -1) return

        val message = if (selectedIndex == correctAnswerButton) {
            "맞았습니다"
        } else {
            "틀렸습니다"
        }
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
        createQuestion(currentOperator)
    }
}
